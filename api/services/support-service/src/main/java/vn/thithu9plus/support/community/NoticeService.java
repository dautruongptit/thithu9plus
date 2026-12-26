package vn.thithu9plus.support.community;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

/** What the header bell shows about the community. */
@Service
public class NoticeService {

    static final String ANSWER = "answer";
    static final String COMMENT = "comment";
    static final String REPLY = "reply";
    static final String THREAD = "thread";
    static final String LIKE_POST = "like-post";
    static final String LIKE_ANSWER = "like-answer";
    static final String ACCEPTED = "accepted";
    static final String VERIFIED = "verified";
    static final String MODERATED = "moderated";

    private static final Map<String, String> TEXT = Map.of(
            ANSWER, "đã trả lời bài viết của bạn",
            COMMENT, "đã bình luận câu trả lời của bạn",
            REPLY, "đã phản hồi bình luận của bạn",
            THREAD, "đã bình luận trong bài viết của bạn",
            LIKE_POST, "đã thích bài viết của bạn",
            LIKE_ANSWER, "đã thích câu trả lời của bạn",
            ACCEPTED, "đã chấp nhận câu trả lời của bạn",
            VERIFIED, "đã xác minh câu trả lời của bạn",
            MODERATED, "Quản trị viên đã xử lý nội dung");

    private record Row(long id, Long actorId, String type, Long postId, boolean unread, java.time.Instant at, String content) {
    }

    private final JdbcClient jdbc;
    private final MemberDirectory directory;

    public NoticeService(JdbcClient jdbc, MemberDirectory directory) {
        this.jdbc = jdbc;
        this.directory = directory;
    }

    /** Nobody is told about their own action, nor twice about the same like. */
    void push(long userId, Long actorId, String type, Long postId) {
        if (Objects.equals(actorId, userId)) {
            return;
        }
        if (type.startsWith("like-") && jdbc.sql("""
                        SELECT COUNT(*) FROM community_notices
                        WHERE user_id = ? AND actor_id = ? AND type = ? AND post_id = ?""")
                .params(userId, actorId, type, postId).query(Long.class).single() > 0) {
            return;
        }
        jdbc.sql("INSERT INTO community_notices (user_id, actor_id, type, post_id, created_at) VALUES (?, ?, ?, ?, ?)")
                .params(userId, actorId, type, postId, Db.now()).update();
    }

    public Views.Feed feed(long userId) {
        List<Row> rows = jdbc.sql("""
                        SELECT n.id, n.actor_id, n.type, n.post_id, n.unread, n.created_at, p.content
                        FROM community_notices n
                        LEFT JOIN community_posts p ON p.id = n.post_id AND p.status = 'VISIBLE'
                        WHERE n.user_id = ? ORDER BY n.created_at DESC, n.id DESC LIMIT 50""")
                .param(userId)
                .query((rs, i) -> new Row(rs.getLong("id"), Db.id(rs, "actor_id"), rs.getString("type"), Db.id(rs, "post_id"),
                        rs.getBoolean("unread"), Db.time(rs, "created_at"), rs.getString("content")))
                .list();
        Map<Long, Member> actors = new HashMap<>(directory.members(rows.stream().map(Row::actorId).filter(Objects::nonNull).toList()));
        long unread = jdbc.sql("SELECT COUNT(*) FROM community_notices WHERE user_id = ? AND unread = TRUE")
                .param(userId).query(Long.class).single();
        return new Views.Feed(unread, rows.stream().map(r -> {
            String message = TEXT.getOrDefault(r.type(), "");
            if (!MODERATED.equals(r.type())) {
                Member actor = r.actorId() == null ? null : actors.get(r.actorId());
                message = (actor == null ? "Một thành viên" : actor.name()) + " " + message;
            }
            boolean open = r.content() != null;
            if (open) {
                message += ": “" + Text.headline(r.content()) + "”";
            }
            return new Views.Notice(r.id(), message, open ? "/hoi-dap/cau-hoi/" + r.postId() : "/hoi-dap", r.at(), r.unread());
        }).toList());
    }

    /** One notice, or all of the member's when no id is given. */
    public void markRead(long userId, Long id) {
        if (id == null) {
            jdbc.sql("UPDATE community_notices SET unread = FALSE WHERE user_id = ?").param(userId).update();
        } else {
            jdbc.sql("UPDATE community_notices SET unread = FALSE WHERE user_id = ? AND id = ?").params(userId, id).update();
        }
    }
}
