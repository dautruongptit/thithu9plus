package vn.thithu9plus.support.community;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.thithu9plus.common.exception.BusinessException;

import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

/** Reports from members and what administrators do about them. */
@Service
public class ModerationService {

    private static final Set<String> STEPS = Set.of("accept", "reject", "hide", "restore", "lock", "unlock");

    /** Words, author, post and state of a reported thing. */
    private record Found(String text, long authorId, Long postId, String status, boolean locked) {
        static final Found NOTHING = new Found("Không còn tồn tại", 0, null, "DELETED", false);
    }

    private record Row(long id, String type, long targetId, long reporterId, String reason, String description,
                       String status, Long moderatorId, Instant createdAt) {
    }

    private final JdbcClient jdbc;
    private final MemberDirectory directory;
    private final NoticeService notices;

    public ModerationService(JdbcClient jdbc, MemberDirectory directory, NoticeService notices) {
        this.jdbc = jdbc;
        this.directory = directory;
        this.notices = notices;
    }

    private Found find(String type, long id) {
        String sql = switch (type) {
            case "POST" -> """
                    SELECT content, author_id, id AS post_id, status, is_locked FROM community_posts WHERE id = ?""";
            case "ANSWER" -> """
                    SELECT a.content, a.author_id, a.post_id, a.status, p.is_locked
                    FROM community_answers a JOIN community_posts p ON p.id = a.post_id WHERE a.id = ?""";
            case "COMMENT" -> """
                    SELECT c.content, c.author_id, a.post_id, c.status, p.is_locked
                    FROM community_comments c JOIN community_answers a ON a.id = c.answer_id
                    JOIN community_posts p ON p.id = a.post_id WHERE c.id = ?""";
            default -> null;
        };
        if (sql == null) {
            return directory.members(List.of(id)).values().stream().findFirst()
                    .map(m -> new Found(m.name(), m.id(), null, "VISIBLE", false)).orElse(Found.NOTHING);
        }
        Optional<Found> found = jdbc.sql(sql).param(id)
                .query((rs, i) -> new Found(rs.getString("content"), rs.getLong("author_id"), rs.getLong("post_id"),
                        rs.getString("status"), rs.getBoolean("is_locked")))
                .optional();
        return found.orElse(Found.NOTHING);
    }

    private static String type(String raw) {
        String type = raw == null ? "" : raw.toUpperCase(java.util.Locale.ROOT);
        if (!Set.of("POST", "ANSWER", "COMMENT", "USER").contains(type)) {
            throw new BusinessException(400, "INVALID_TARGET", "Không rõ nội dung được báo cáo");
        }
        return type;
    }

    @Transactional
    public void report(Member me, String targetType, long targetId, String reason, String description) {
        String type = type(targetType);
        if (!"VISIBLE".equals(find(type, targetId).status())) {
            throw new BusinessException(404, "TARGET_NOT_FOUND", "Nội dung không còn tồn tại");
        }
        String why = Text.required(reason, 1, 100, "lý do");
        String more = description == null ? "" : description.strip();
        if (jdbc.sql("""
                        SELECT COUNT(*) FROM community_reports
                        WHERE status = 'OPEN' AND reporter_id = ? AND target_type = ? AND target_id = ?""")
                .params(me.id(), type, targetId).query(Long.class).single() > 0) {
            throw new BusinessException(409, "ALREADY_REPORTED", "Bạn đã báo cáo nội dung này, quản trị viên đang xem xét");
        }
        jdbc.sql("""
                        INSERT INTO community_reports (target_type, target_id, reporter_id, reason, description, created_at)
                        VALUES (?, ?, ?, ?, ?, ?)""")
                .params(type, targetId, me.id(), why, more.length() > 500 ? more.substring(0, 500) : more, Db.now())
                .update();
    }

    private static final String REPORTS = """
            SELECT id, target_type, target_id, reporter_id, reason, description, status, moderator_id, created_at
            FROM community_reports""";

    private static Row row(java.sql.ResultSet rs, int i) throws java.sql.SQLException {
        return new Row(rs.getLong("id"), rs.getString("target_type"), rs.getLong("target_id"), rs.getLong("reporter_id"),
                rs.getString("reason"), rs.getString("description"), rs.getString("status"), Db.id(rs, "moderator_id"),
                Db.time(rs, "created_at"));
    }

    /** The newest hundred, waiting or already dealt with. */
    public List<Views.Report> reports(boolean open) {
        List<Row> rows = jdbc.sql(REPORTS + (open ? " WHERE status = 'OPEN'" : " WHERE status <> 'OPEN'")
                + " ORDER BY created_at DESC, id DESC LIMIT 100").query(ModerationService::row).list();
        List<Found> targets = rows.stream().map(r -> find(r.type(), r.targetId())).toList();
        Set<Long> people = new HashSet<>();
        rows.forEach(r -> {
            people.add(r.reporterId());
            if (r.moderatorId() != null) {
                people.add(r.moderatorId());
            }
        });
        targets.forEach(t -> people.add(t.authorId()));
        people.remove(0L);
        Map<Long, Member> members = directory.members(people);
        return java.util.stream.IntStream.range(0, rows.size()).mapToObj(i -> {
            Row r = rows.get(i);
            Found t = targets.get(i);
            return new Views.Report(r.id(), r.type().toLowerCase(java.util.Locale.ROOT), r.targetId(), r.reason(),
                    r.description(), r.status().toLowerCase(java.util.Locale.ROOT), r.createdAt(),
                    author(members, r.reporterId()), r.moderatorId() == null ? null : author(members, r.moderatorId()),
                    new Views.Target(t.text(), t.authorId() == 0 ? null : author(members, t.authorId()), t.postId(),
                            "HIDDEN".equals(t.status()), t.locked(), !"DELETED".equals(t.status())));
        }).toList();
    }

    private static Member.Author author(Map<Long, Member> members, long id) {
        Member member = members.get(id);
        return member == null ? Member.unknown(id) : member.toAuthor();
    }

    /** accept and reject close the report; the others act on the content and leave the report as it is. */
    @Transactional
    public void moderate(Member admin, long reportId, String step) {
        if (step == null || !STEPS.contains(step)) {
            throw new BusinessException(400, "INVALID_STEP", "Thao tác không hợp lệ");
        }
        Row report = jdbc.sql(REPORTS + " WHERE id = ?").param(reportId).query(ModerationService::row).optional()
                .orElseThrow(() -> new BusinessException(404, "REPORT_NOT_FOUND", "Báo cáo không còn tồn tại"));
        Found target = find(report.type(), report.targetId());
        boolean acts = !step.equals("accept") && !step.equals("reject");
        if (!acts) {
            jdbc.sql("UPDATE community_reports SET status = ?, moderator_id = ?, resolved_at = ? WHERE id = ?")
                    .params(step.equals("accept") ? "ACCEPTED" : "REJECTED", admin.id(), Db.now(), reportId).update();
        } else if (step.equals("hide") || step.equals("restore")) {
            if (report.type().equals("USER") || "DELETED".equals(target.status())) {
                throw new BusinessException(400, "NOTHING_TO_HIDE", "Không còn nội dung để ẩn hoặc khôi phục");
            }
            String table = switch (report.type()) {
                case "POST" -> "community_posts";
                case "ANSWER" -> "community_answers";
                default -> "community_comments";
            };
            jdbc.sql("UPDATE " + table + " SET status = ? WHERE id = ?")
                    .params(step.equals("hide") ? "HIDDEN" : "VISIBLE", report.targetId()).update();
        } else {
            if (target.postId() == null) {
                throw new BusinessException(400, "NO_DISCUSSION", "Báo cáo này không gắn với thảo luận nào");
            }
            jdbc.sql("UPDATE community_posts SET is_locked = ? WHERE id = ?").params(step.equals("lock"), target.postId()).update();
        }
        jdbc.sql("INSERT INTO community_mod_log (moderator_id, action, target_type, target_id, created_at) VALUES (?, ?, ?, ?, ?)")
                .params(admin.id(), step, report.type(), report.targetId(), Db.now()).update();
        if (acts && target.authorId() != 0) {
            notices.push(target.authorId(), admin.id(), NoticeService.MODERATED,
                    step.equals("hide") && report.type().equals("POST") ? null : target.postId());
        }
    }

    public List<Views.LogEntry> log() {
        record Entry(long id, long moderatorId, String action, String type, long targetId, Instant createdAt) {
        }
        List<Entry> entries = jdbc.sql("""
                        SELECT id, moderator_id, action, target_type, target_id, created_at
                        FROM community_mod_log ORDER BY created_at DESC, id DESC LIMIT 100""")
                .query((rs, i) -> new Entry(rs.getLong("id"), rs.getLong("moderator_id"), rs.getString("action"),
                        rs.getString("target_type"), rs.getLong("target_id"), Db.time(rs, "created_at")))
                .list();
        Map<Long, Member> members = directory.members(entries.stream().map(Entry::moderatorId).toList());
        return entries.stream().map(e -> new Views.LogEntry(e.id(), e.action(), e.type().toLowerCase(java.util.Locale.ROOT),
                author(members, e.moderatorId()), e.createdAt(), find(e.type(), e.targetId()).text())).toList();
    }
}
