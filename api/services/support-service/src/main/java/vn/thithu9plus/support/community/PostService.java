package vn.thithu9plus.support.community;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.thithu9plus.common.exception.BusinessException;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** Posts, what members do with them, and the lists they appear in. */
@Service
public class PostService {

    /** What to list. {@code author} and {@code saved} narrow it; state is unanswered, discussing, solved or verified. */
    public record Query(Long author, boolean saved, String state, int days, boolean popular, int page, int size) {
    }

    private record Row(long id, long authorId, String content, boolean locked, Instant createdAt, Instant updatedAt,
                       Long acceptedId, long likes, long answers, boolean liked, boolean saved) {
    }

    private static final String VERIFIED = """
            EXISTS (SELECT 1 FROM community_answers v WHERE v.post_id = p.id AND v.status = 'VISIBLE' AND v.verified_by IS NOT NULL)""";

    /** Wrapped so the list can be ordered by the counts. */
    private static final String SELECT = """
            SELECT p.id, p.author_id, p.content, p.is_locked, p.created_at, p.updated_at, acc.id AS accepted_id,
              (SELECT COUNT(*) FROM community_likes l WHERE l.target_type = 'POST' AND l.target_id = p.id) AS likes,
              (SELECT COUNT(*) FROM community_answers a WHERE a.post_id = p.id AND a.status = 'VISIBLE'
                 AND a.author_id NOT IN (:hidden)) AS answers,
              (SELECT COUNT(*) FROM community_views w WHERE w.post_id = p.id) AS viewers,
              (SELECT COUNT(*) FROM community_likes l WHERE l.target_type = 'POST' AND l.target_id = p.id AND l.user_id = :me) AS liked,
              (SELECT COUNT(*) FROM community_saves s WHERE s.post_id = p.id AND s.user_id = :me) AS saved
            FROM community_posts p
            LEFT JOIN community_answers acc ON acc.id = p.accepted_answer_id AND acc.status = 'VISIBLE'
            WHERE p.status = 'VISIBLE' AND p.author_id NOT IN (:hidden)""";

    private final JdbcClient jdbc;
    private final MemberDirectory directory;
    private final FileService files;
    private final NoticeService notices;
    private final Blocks blocks;

    public PostService(JdbcClient jdbc, MemberDirectory directory, FileService files, NoticeService notices,
                       Blocks blocks) {
        this.blocks = blocks;
        this.jdbc = jdbc;
        this.directory = directory;
        this.files = files;
        this.notices = notices;
    }

    public Views.Page<Views.Post> list(long me, Query query) {
        int size = Math.max(1, Math.min(query.size(), 100));
        int page = Math.max(0, query.page());
        StringBuilder where = new StringBuilder();
        Map<String, Object> params = new HashMap<>();
        params.put("me", me);
        params.put("hidden", Blocks.clause(blocks.hiddenFrom(me)));
        where.append(" AND p.author_id NOT IN (:hidden)");
        if (query.author() != null) {
            where.append(" AND p.author_id = :author");
            params.put("author", query.author());
        }
        if (query.saved()) {
            where.append(" AND EXISTS (SELECT 1 FROM community_saves sv WHERE sv.post_id = p.id AND sv.user_id = :me)");
        }
        if (query.days() > 0) {
            where.append(" AND p.created_at >= :since");
            params.put("since", Db.at(Instant.now().minus(Duration.ofDays(Math.min(query.days(), 3650)))));
        }
        String answered = "EXISTS (SELECT 1 FROM community_answers n WHERE n.post_id = p.id AND n.status = 'VISIBLE')";
        String accepted = "EXISTS (SELECT 1 FROM community_answers c WHERE c.id = p.accepted_answer_id AND c.status = 'VISIBLE')";
        switch (query.state() == null ? "" : query.state()) {
            case "unanswered" -> where.append(" AND NOT ").append(answered);
            case "discussing" -> where.append(" AND ").append(answered).append(" AND NOT ").append(accepted);
            case "solved" -> where.append(" AND ").append(accepted);
            case "verified" -> where.append(" AND ").append(VERIFIED);
            default -> {
            }
        }
        long total = jdbc.sql("SELECT COUNT(*) FROM community_posts p WHERE p.status = 'VISIBLE'" + where)
                .params(params).query(Long.class).single();
        String order = query.popular()
                ? " ORDER BY t.likes * 3 + t.answers * 5 + t.viewers / 20.0 DESC, t.created_at DESC, t.id DESC"
                : " ORDER BY t.created_at DESC, t.id DESC";
        params.put("size", size);
        params.put("offset", (long) page * size);
        List<Row> rows = jdbc.sql("SELECT * FROM (" + SELECT + where + ") t" + order + " LIMIT :size OFFSET :offset")
                .params(params).query(PostService::row).list();
        return new Views.Page<>(views(rows), total, page, size);
    }

    private static Row row(java.sql.ResultSet rs, int i) throws java.sql.SQLException {
        return new Row(rs.getLong("id"), rs.getLong("author_id"), rs.getString("content"), rs.getBoolean("is_locked"),
                Db.time(rs, "created_at"), Db.time(rs, "updated_at"), Db.id(rs, "accepted_id"), rs.getLong("likes"),
                rs.getLong("answers"), rs.getLong("liked") > 0, rs.getLong("saved") > 0);
    }

    private List<Views.Post> views(List<Row> rows) {
        Map<Long, Member> members = directory.members(rows.stream().map(Row::authorId).toList());
        Map<Long, List<Views.FileView>> attached = files.forTargets("POST", rows.stream().map(Row::id).toList());
        List<Views.Post> posts = new ArrayList<>();
        for (Row r : rows) {
            Member author = members.get(r.authorId());
            posts.add(new Views.Post(r.id(), author == null ? Member.unknown(r.authorId()) : author.toAuthor(),
                    Text.headline(r.content()), r.content(), attached.getOrDefault(r.id(), List.of()), r.createdAt(),
                    r.updatedAt(), r.likes(), r.answers(), r.liked(), r.saved(), r.acceptedId(), r.locked()));
        }
        return posts;
    }

    /** The post as this member sees it; 404 when it is gone, hidden or never was. */
    public Views.Post get(long me, long id) {
        List<Row> rows = jdbc.sql(SELECT + " AND p.id = :id").param("me", me).param("id", id)
                .param("hidden", Blocks.clause(blocks.hiddenFrom(me))).query(PostService::row).list();
        if (rows.isEmpty()) {
            throw missing();
        }
        return views(rows).get(0);
    }

    static BusinessException missing() {
        return new BusinessException(404, "POST_NOT_FOUND", "Bài viết không tồn tại hoặc đã bị gỡ");
    }

    /** Opening a post counts once for each member. */
    public void viewed(long me, long id) {
        if (jdbc.sql("SELECT COUNT(*) FROM community_views WHERE post_id = ? AND user_id = ?")
                .params(id, me).query(Long.class).single() > 0) {
            return;
        }
        try {
            jdbc.sql("INSERT INTO community_views (post_id, user_id) VALUES (?, ?)").params(id, me).update();
        } catch (DuplicateKeyException ignored) {
            // the same page opened twice at once
        }
    }

    private static String content(String raw, List<Long> fileIds) {
        boolean pictured = fileIds != null && !fileIds.isEmpty();
        String text = raw == null ? "" : raw.strip();
        if (text.isEmpty() && !pictured) {
            throw new BusinessException(400, "CONTENT_TOO_SHORT", "Hãy viết gì đó hoặc thêm ảnh");
        }
        if (text.length() > Text.MAX_POST) {
            throw new BusinessException(400, "CONTENT_TOO_LONG", "Nội dung tối đa " + Text.MAX_POST + " ký tự");
        }
        return text;
    }

    @Transactional
    public Views.Post create(Member me, String raw, List<Long> fileIds) {
        String text = content(raw, fileIds);
        var now = Db.now();
        GeneratedKeyHolder key = new GeneratedKeyHolder();
        jdbc.sql("INSERT INTO community_posts (author_id, content, created_at, updated_at) VALUES (?, ?, ?, ?)")
                .params(me.id(), text, now, now).update(key, "id");
        long id = key.getKey().longValue();
        files.attach(me.id(), "POST", id, fileIds);
        return get(me.id(), id);
    }

    private long authorOf(long id) {
        return jdbc.sql("SELECT author_id FROM community_posts WHERE id = ? AND status = 'VISIBLE'")
                .param(id).query(Long.class).optional().orElseThrow(PostService::missing);
    }

    private void requireVisible(long me, long author) {
        if (blocks.hiddenFrom(me).contains(author)) {
            throw missing();
        }
    }

    private void requireOwn(Member me, long id) {
        if (authorOf(id) != me.id()) {
            throw new BusinessException(403, "NOT_YOURS", "Bạn chỉ sửa hoặc xóa được bài viết của mình");
        }
    }

    @Transactional
    public Views.Post update(Member me, long id, String raw, List<Long> fileIds) {
        requireOwn(me, id);
        String text = content(raw, fileIds);
        jdbc.sql("UPDATE community_posts SET content = ?, updated_at = ? WHERE id = ?").params(text, Db.now(), id).update();
        files.attach(me.id(), "POST", id, fileIds);
        return get(me.id(), id);
    }

    public void delete(Member me, long id) {
        requireOwn(me, id);
        jdbc.sql("UPDATE community_posts SET status = 'DELETED' WHERE id = ?").param(id).update();
    }

    @Transactional
    public Views.Post like(Member me, long id, boolean on) {
        long author = authorOf(id);
        requireVisible(me.id(), author);
        if (on && author == me.id()) {
            throw new BusinessException(400, "OWN_CONTENT", "Bạn không thể tự thích bài viết của mình");
        }
        if (Likes.set(jdbc, "POST", id, me.id(), on) && on) {
            notices.push(author, me.id(), NoticeService.LIKE_POST, id);
        }
        return get(me.id(), id);
    }

    @Transactional
    public Views.Post save(Member me, long id, boolean on) {
        requireVisible(me.id(), authorOf(id));
        jdbc.sql("DELETE FROM community_saves WHERE user_id = ? AND post_id = ?").params(me.id(), id).update();
        if (on) {
            jdbc.sql("INSERT INTO community_saves (user_id, post_id, created_at) VALUES (?, ?, ?)")
                    .params(me.id(), id, Db.now()).update();
        }
        return get(me.id(), id);
    }

    public List<Views.Link> featured(long me) {
        return list(me, new Query(null, false, "", 0, true, 0, 4)).items().stream()
                .map(p -> new Views.Link(p.id(), p.title())).toList();
    }
}
