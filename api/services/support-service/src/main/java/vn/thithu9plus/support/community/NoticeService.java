package vn.thithu9plus.support.community;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

/** What the header bell shows about the community, friends and messages. */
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
    static final String FRIEND_REQUEST = "friend-request";
    static final String FRIEND_ACCEPT = "friend-accept";
    static final String MESSAGE = "message";

    private static final Map<String, String> TEXT = Map.ofEntries(
            Map.entry(ANSWER, "đã trả lời bài viết của bạn"),
            Map.entry(COMMENT, "đã bình luận câu trả lời của bạn"),
            Map.entry(REPLY, "đã phản hồi bình luận của bạn"),
            Map.entry(THREAD, "đã bình luận trong bài viết của bạn"),
            Map.entry(LIKE_POST, "đã thích bài viết của bạn"),
            Map.entry(LIKE_ANSWER, "đã thích câu trả lời của bạn"),
            Map.entry(ACCEPTED, "đã chấp nhận câu trả lời của bạn"),
            Map.entry(VERIFIED, "đã xác minh câu trả lời của bạn"),
            Map.entry(MODERATED, "Quản trị viên đã xử lý nội dung"),
            Map.entry(FRIEND_REQUEST, "đã gửi cho bạn lời mời kết bạn"),
            Map.entry(FRIEND_ACCEPT, "đã chấp nhận lời mời kết bạn của bạn"),
            Map.entry(MESSAGE, "đã nhắn tin cho bạn"));

    private record Row(long id, Long actorId, String type, Long postId, Long conversationId, boolean unread,
                       java.time.Instant at, String content) {
    }

    private final JdbcClient jdbc;
    private final MemberDirectory directory;
    private final Blocks blocks;

    public NoticeService(JdbcClient jdbc, MemberDirectory directory, Blocks blocks) {
        this.blocks = blocks;
        this.jdbc = jdbc;
        this.directory = directory;
    }

    /** Nobody is told about their own action, nor twice about the same like. */
    void push(long userId, Long actorId, String type, Long postId) {
        if (Objects.equals(actorId, userId)
                || (actorId != null && !MODERATED.equals(type) && blocks.between(userId, actorId))) {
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

    /** A friend request or its answer. A newer one from the same person replaces the older. */
    void pushSocial(long userId, long actorId, String type) {
        forget(userId, actorId, type);
        push(userId, actorId, type, null);
    }

    void forget(long userId, long actorId, String type) {
        jdbc.sql("DELETE FROM community_notices WHERE user_id = ? AND actor_id = ? AND type = ?")
                .params(userId, actorId, type).update();
    }

    /** One waiting notice for each conversation, however many messages arrive. */
    void pushMessage(long userId, long actorId, long conversationId) {
        jdbc.sql("DELETE FROM community_notices WHERE user_id = ? AND type = ? AND conversation_id = ?")
                .params(userId, MESSAGE, conversationId).update();
        jdbc.sql("""
                        INSERT INTO community_notices (user_id, actor_id, type, conversation_id, created_at)
                        VALUES (?, ?, ?, ?, ?)""")
                .params(userId, actorId, MESSAGE, conversationId, Db.now()).update();
    }

    void readMessages(long userId, long conversationId) {
        jdbc.sql("UPDATE community_notices SET unread = FALSE WHERE user_id = ? AND type = ? AND conversation_id = ?")
                .params(userId, MESSAGE, conversationId).update();
    }

    public Views.Feed feed(long userId) {
        var hidden = Blocks.clause(blocks.around(userId));
        List<Row> rows = jdbc.sql("""
                        SELECT n.id, n.actor_id, n.type, n.post_id, n.conversation_id, n.unread, n.created_at, p.content
                        FROM community_notices n
                        LEFT JOIN community_posts p ON p.id = n.post_id AND p.status = 'VISIBLE'
                        WHERE n.user_id = :me
                          AND (n.actor_id IS NULL OR n.type = 'moderated' OR n.actor_id NOT IN (:hidden))
                        ORDER BY n.created_at DESC, n.id DESC LIMIT 50""")
                .param("me", userId).param("hidden", hidden)
                .query((rs, i) -> new Row(rs.getLong("id"), Db.id(rs, "actor_id"), rs.getString("type"), Db.id(rs, "post_id"),
                        Db.id(rs, "conversation_id"), rs.getBoolean("unread"), Db.time(rs, "created_at"), rs.getString("content")))
                .list();
        Map<Long, Member> actors = new HashMap<>(directory.members(rows.stream().map(Row::actorId).filter(Objects::nonNull).toList()));
        long unread = jdbc.sql("""
                        SELECT COUNT(*) FROM community_notices n
                        WHERE n.user_id = :me AND n.unread = TRUE
                          AND (n.actor_id IS NULL OR n.type = 'moderated' OR n.actor_id NOT IN (:hidden))""")
                .param("me", userId).param("hidden", hidden).query(Long.class).single();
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
            String link = switch (r.type()) {
                case FRIEND_REQUEST -> "/hoi-dap/ban-be/loi-moi";
                case FRIEND_ACCEPT -> "/hoi-dap/thanh-vien/" + r.actorId();
                case MESSAGE -> "/tin-nhan/" + r.conversationId();
                default -> open ? "/hoi-dap/cau-hoi/" + r.postId() : "/hoi-dap";
            };
            return new Views.Notice(r.id(), message, link, r.at(), r.unread());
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
