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
import java.util.Collection;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

/**
 * Private messages. Anyone may write to anyone unless one of the two blocked the other; only the two
 * members of a conversation can read it.
 */
@Service
public class ChatService {

    static final int MAX_TEXT = 2000;
    static final int PER_MINUTE = 30;
    static final int PER_DAY = 1000;
    /** First messages to people one is not friends with. */
    static final int NEW_PER_HOUR = 10;
    static final int NEW_PER_DAY = 30;
    private static final int MAX_SHOWN = 500;
    private static final int MAX_INBOX = 200;

    private record Talk(long id, long low, long high) {
        long other(long me) {
            return me == low ? high : low;
        }
    }

    private record State(boolean pinned, boolean markedUnread, long readId, long hiddenId) {
        static final State NEW = new State(false, false, 0, 0);
    }

    private record Row(long id, long conversationId, long senderId, String content, Long postId, Long replyToId,
                       boolean recalled, Instant createdAt) {
    }

    /** A conversation the member still sees, before anything is looked up for showing it. */
    private record Entry(Talk talk, long lastId, long unread, State state) {
    }

    private final JdbcClient jdbc;
    private final MemberDirectory directory;
    private final Blocks blocks;
    private final FriendService friends;
    private final FileService files;
    private final NoticeService notices;
    private final CommunityAccess access;

    public ChatService(JdbcClient jdbc, MemberDirectory directory, Blocks blocks, FriendService friends,
                       FileService files, NoticeService notices, CommunityAccess access) {
        this.jdbc = jdbc;
        this.directory = directory;
        this.blocks = blocks;
        this.friends = friends;
        this.files = files;
        this.notices = notices;
        this.access = access;
    }

    private static Talk talk(java.sql.ResultSet rs, int i) throws java.sql.SQLException {
        return new Talk(rs.getLong("id"), rs.getLong("user_low"), rs.getLong("user_high"));
    }

    /** The conversation, if the member is one of its two; otherwise it does not exist for them. */
    private Talk talk(long me, long id) {
        return jdbc.sql("SELECT id, user_low, user_high FROM social_conversations WHERE id = ? AND (user_low = ? OR user_high = ?)")
                .params(id, me, me).query(ChatService::talk).optional()
                .orElseThrow(() -> new BusinessException(404, "CONVERSATION_NOT_FOUND", "Không tìm thấy cuộc trò chuyện"));
    }

    /** Old messages stay readable, but nothing new goes to an account that is not in use. */
    private static boolean reachable(Map<Long, Member> members, long id) {
        return members.get(id) == null || members.get(id).active();
    }

    private Long existing(long low, long high) {
        return jdbc.sql("SELECT id FROM social_conversations WHERE user_low = ? AND user_high = ?")
                .params(low, high).query(Long.class).optional().orElse(null);
    }

    /** The conversation with that member, started if they may be written to. An old one opens even after a block. */
    public long open(long me, long other) {
        if (me == other) {
            throw new BusinessException(400, "OWN_ACCOUNT", "Bạn không thể nhắn tin cho chính mình");
        }
        long low = Math.min(me, other);
        long high = Math.max(me, other);
        Long id = existing(low, high);
        if (id != null) {
            return id;
        }
        access.writer(me);
        friends.requireActive(other);
        if (blocks.between(me, other)) {
            throw new BusinessException(403, "BLOCKED", "Không thể nhắn tin cho thành viên này");
        }
        try {
            jdbc.sql("INSERT INTO social_conversations (user_low, user_high, created_at) VALUES (?, ?, ?)")
                    .params(low, high, Db.now()).update();
        } catch (DuplicateKeyException ignored) {
            // both opened it at once
        }
        return existing(low, high);
    }

    // ---- reading

    private Map<Long, State> states(long me) {
        Map<Long, State> found = new HashMap<>();
        jdbc.sql("""
                        SELECT conversation_id, pinned, marked_unread, read_id, hidden_id
                        FROM social_conversation_states WHERE user_id = ?""")
                .param(me)
                .query(rs -> {
                    found.put(rs.getLong("conversation_id"), state(rs));
                });
        return found;
    }

    private static State state(java.sql.ResultSet rs) throws java.sql.SQLException {
        return new State(rs.getBoolean("pinned"), rs.getBoolean("marked_unread"), rs.getLong("read_id"), rs.getLong("hidden_id"));
    }

    private State state(long conversationId, long userId) {
        return jdbc.sql("""
                        SELECT pinned, marked_unread, read_id, hidden_id FROM social_conversation_states
                        WHERE conversation_id = ? AND user_id = ?""")
                .params(conversationId, userId).query((rs, i) -> state(rs)).optional().orElse(State.NEW);
    }

    /** Starts with a space of its own: a text block would lose it. */
    private static final String NOT_DELETED =
            " AND NOT EXISTS (SELECT 1 FROM social_deleted_messages d WHERE d.message_id = m.id AND d.user_id = :me)";

    /** Conversations with something in them, pinned first and then the latest. */
    private List<Entry> entries(long me) {
        Map<Long, Talk> talks = new HashMap<>();
        jdbc.sql("SELECT id, user_low, user_high FROM social_conversations WHERE user_low = :me OR user_high = :me")
                .param("me", me).query(ChatService::talk).list().forEach(t -> talks.put(t.id(), t));
        if (talks.isEmpty()) {
            return List.of();
        }
        Map<Long, State> states = states(me);
        Map<Long, Long> unread = new HashMap<>();
        jdbc.sql("""
                        SELECT m.conversation_id, COUNT(*) AS n FROM social_messages m
                        JOIN social_conversations c ON c.id = m.conversation_id
                        LEFT JOIN social_conversation_states s ON s.conversation_id = c.id AND s.user_id = :me
                        WHERE (c.user_low = :me OR c.user_high = :me) AND m.sender_id <> :me AND m.recalled = FALSE
                          AND m.id > COALESCE(s.read_id, 0)""" + NOT_DELETED + " GROUP BY m.conversation_id")
                .param("me", me)
                .query(rs -> {
                    unread.put(rs.getLong("conversation_id"), rs.getLong("n"));
                });
        List<Entry> entries = new ArrayList<>();
        jdbc.sql("""
                        SELECT m.conversation_id, MAX(m.id) AS last_id FROM social_messages m
                        JOIN social_conversations c ON c.id = m.conversation_id
                        WHERE (c.user_low = :me OR c.user_high = :me)""" + NOT_DELETED + " GROUP BY m.conversation_id")
                .param("me", me)
                .query(rs -> {
                    long id = rs.getLong("conversation_id");
                    long last = rs.getLong("last_id");
                    State state = states.getOrDefault(id, State.NEW);
                    if (last > state.hiddenId()) {
                        entries.add(new Entry(talks.get(id), last, unread.getOrDefault(id, 0L), state));
                    }
                });
        entries.sort(Comparator.comparing((Entry e) -> !e.state().pinned()).thenComparing(e -> -e.lastId()));
        return entries;
    }

    /** Conversations waiting to be read. A blocked member no longer counts. */
    public long waiting(long me) {
        Set<Long> hidden = blocks.around(me);
        return entries(me).stream()
                .filter(e -> (e.unread() > 0 || e.state().markedUnread()) && !hidden.contains(e.talk().other(me)))
                .count();
    }

    public List<Views.Conversation> inbox(long me) {
        List<Entry> entries = entries(me).stream().limit(MAX_INBOX).toList();
        if (entries.isEmpty()) {
            return List.of();
        }
        List<Row> rows = jdbc.sql(SELECT + " WHERE m.id IN (:ids)")
                .param("ids", entries.stream().map(Entry::lastId).toList()).query(ChatService::row).list();
        Map<Long, Views.Message> last = new HashMap<>();
        List<Views.Message> views = views(me, rows);
        for (int i = 0; i < rows.size(); i++) {
            last.put(rows.get(i).conversationId(), views.get(i));
        }
        Map<Long, Member> members = directory.members(entries.stream().map(e -> e.talk().other(me)).toList());
        Set<Long> hidden = blocks.around(me);
        return entries.stream().map(e -> {
            long other = e.talk().other(me);
            return new Views.Conversation(e.talk().id(), author(members, other), last.get(e.talk().id()),
                    hidden.contains(other) ? 0 : e.unread(), e.state().pinned(),
                    !hidden.contains(other) && e.state().markedUnread());
        }).toList();
    }

    private static Member.Author author(Map<Long, Member> members, long id) {
        Member member = members.get(id);
        return member == null ? Member.unknown(id) : member.toAuthor();
    }

    private static final String SELECT = """
            SELECT m.id, m.conversation_id, m.sender_id, m.content, m.post_id, m.reply_to_id, m.recalled, m.created_at
            FROM social_messages m""";

    private static Row row(java.sql.ResultSet rs, int i) throws java.sql.SQLException {
        return new Row(rs.getLong("id"), rs.getLong("conversation_id"), rs.getLong("sender_id"), rs.getString("content"),
                Db.id(rs, "post_id"), Db.id(rs, "reply_to_id"), rs.getBoolean("recalled"), Db.time(rs, "created_at"));
    }

    public Views.Chat chat(long me, long id, int size) {
        Talk talk = talk(me, id);
        long other = talk.other(me);
        int limit = Math.max(1, Math.min(size, MAX_SHOWN));
        List<Row> rows = new ArrayList<>(jdbc.sql(SELECT + " WHERE m.conversation_id = :id" + NOT_DELETED
                        + " ORDER BY m.id DESC LIMIT :size")
                .param("id", id).param("me", me).param("size", limit + 1).query(ChatService::row).list());
        boolean more = rows.size() > limit;
        if (more) {
            rows.remove(rows.size() - 1);
        }
        Collections.reverse(rows);
        State mine = state(id, me);
        boolean blocked = blocks.between(me, other);
        Map<Long, Member> members = directory.members(List.of(other));
        String problem = blocked ? "Không thể nhắn tin vì một bên đã chặn bên kia"
                : reachable(members, other) ? null : FriendService.UNAVAILABLE;
        return new Views.Chat(id, author(members, other), mine.pinned(), problem, blocks.by(me, other),
                blocked ? 0 : state(id, other).readId(), views(me, rows), more);
    }

    private Map<Long, String> sharedPosts(long me, Collection<Long> ids) {
        Map<Long, String> found = new HashMap<>();
        if (!ids.isEmpty()) {
            jdbc.sql("""
                            SELECT id, content FROM community_posts
                            WHERE status = 'VISIBLE' AND id IN (:ids) AND author_id NOT IN (:hidden)""")
                    .param("ids", ids).param("hidden", Blocks.clause(blocks.hiddenFrom(me)))
                    .query(rs -> {
                        found.put(rs.getLong("id"), Text.headline(rs.getString("content")));
                    });
        }
        return found;
    }

    /** The one line standing for each of these messages where it is quoted. */
    private Map<Long, String> quotes(long me, Collection<Long> ids) {
        Map<Long, String> found = new HashMap<>();
        if (ids.isEmpty()) {
            return found;
        }
        List<Row> rows = jdbc.sql(SELECT + " WHERE m.id IN (:ids)" + NOT_DELETED)
                .param("ids", ids).param("me", me).query(ChatService::row).list();
        Map<Long, List<Views.FileView>> pictures = files.forTargets(FileService.MESSAGE, ids);
        for (Row r : rows) {
            String text = r.content();
            if (r.recalled()) {
                text = "Tin nhắn đã được thu hồi";
            } else if (text.isEmpty()) {
                text = pictures.containsKey(r.id()) ? "Ảnh" : "Bài viết được chia sẻ";
            } else if (text.codePointCount(0, text.length()) > 100) {
                text = text.substring(0, text.offsetByCodePoints(0, 99)) + "…";
            }
            found.put(r.id(), text);
        }
        return found;
    }

    private List<Views.Message> views(long me, List<Row> rows) {
        Map<Long, List<Views.FileView>> pictures = files.forTargets(FileService.MESSAGE, rows.stream().map(Row::id).toList());
        Map<Long, String> posts = sharedPosts(me, rows.stream().map(Row::postId).filter(Objects::nonNull).distinct().toList());
        Map<Long, String> quoted = quotes(me, rows.stream().map(Row::replyToId).filter(Objects::nonNull).distinct().toList());
        return rows.stream().map(r -> {
            List<Views.FileView> attached = pictures.getOrDefault(r.id(), List.of());
            String title = r.postId() == null ? null : posts.get(r.postId());
            return new Views.Message(r.id(), r.senderId() == me, r.content(),
                    r.recalled() || attached.isEmpty() ? null : attached.get(0),
                    title == null ? null : new Views.Shared(r.postId(), title), r.postId() != null && title == null,
                    r.recalled() || r.replyToId() == null ? null
                            : new Views.Quote(r.replyToId(), quoted.getOrDefault(r.replyToId(), "Tin nhắn đã xóa")),
                    r.recalled(), r.createdAt());
        }).toList();
    }

    // ---- writing

    private long sentSince(long me, Duration ago) {
        return jdbc.sql("SELECT COUNT(*) FROM social_messages WHERE sender_id = ? AND created_at > ?")
                .params(me, Db.at(Instant.now().minus(ago))).query(Long.class).single();
    }

    @Transactional
    public Views.Message send(Member me, long id, String raw, Long fileId, Long postId, Long replyToId) {
        Talk talk = talk(me.id(), id);
        long other = talk.other(me.id());
        if (blocks.between(me.id(), other)) {
            throw new BusinessException(403, "BLOCKED", "Không thể nhắn tin vì một bên đã chặn bên kia");
        }
        if (!reachable(directory.members(List.of(other)), other)) {
            throw new BusinessException(403, "UNAVAILABLE", FriendService.UNAVAILABLE);
        }
        String text = raw == null ? "" : raw.strip();
        if (text.isEmpty() && fileId == null && postId == null) {
            throw new BusinessException(400, "CONTENT_TOO_SHORT", "Hãy nhập tin nhắn");
        }
        if (text.length() > MAX_TEXT) {
            throw new BusinessException(400, "CONTENT_TOO_LONG", "Tin nhắn tối đa " + MAX_TEXT + " ký tự");
        }
        if (sentSince(me.id(), Duration.ofMinutes(1)) >= PER_MINUTE || sentSince(me.id(), Duration.ofDays(1)) >= PER_DAY) {
            throw new BusinessException(429, "TOO_MANY", "Bạn gửi tin quá nhanh, vui lòng thử lại sau");
        }
        if (postId != null && !sharedPosts(me.id(), List.of(postId)).containsKey(postId)) {
            throw PostService.missing();
        }
        long before = jdbc.sql("SELECT COUNT(*) FROM social_messages WHERE conversation_id = ?")
                .param(id).query(Long.class).single();
        if (before == 0 && !friends.areFriends(me.id(), other)) {
            friends.attempt(me.id(), "CHAT", NEW_PER_HOUR, NEW_PER_DAY);
        }
        Long reply = replyToId == null ? null : jdbc.sql("SELECT id FROM social_messages WHERE id = ? AND conversation_id = ?")
                .params(replyToId, id).query(Long.class).optional().orElse(null);
        GeneratedKeyHolder key = new GeneratedKeyHolder();
        jdbc.sql("""
                        INSERT INTO social_messages (conversation_id, sender_id, content, post_id, reply_to_id, created_at)
                        VALUES (?, ?, ?, ?, ?, ?)""")
                .params(id, me.id(), text, postId, reply, Db.now()).update(key, "id");
        long messageId = key.getKey().longValue();
        if (fileId != null) {
            files.attach(me.id(), FileService.MESSAGE, messageId, List.of(fileId));
            boolean picture = files.forTargets(FileService.MESSAGE, List.of(messageId)).get(messageId).get(0)
                    .type().startsWith("image/");
            if (!picture) {
                throw new BusinessException(400, "INVALID_FILE", "Chỉ gửi được ảnh");
            }
        }
        set(id, me.id(), "read_id", messageId);
        set(id, me.id(), "marked_unread", false);
        notices.pushMessage(other, me.id(), id);
        return views(me.id(), List.of(find(messageId))).get(0);
    }

    private Row find(long messageId) {
        return jdbc.sql(SELECT + " WHERE m.id = ?").param(messageId).query(ChatService::row).optional()
                .orElseThrow(ChatService::missingMessage);
    }

    private static BusinessException missingMessage() {
        return new BusinessException(404, "MESSAGE_NOT_FOUND", "Tin nhắn không còn tồn tại");
    }

    /** A message of one of the member's own conversations. */
    private Row message(long me, long messageId) {
        Row row = find(messageId);
        boolean mine = jdbc.sql("SELECT COUNT(*) FROM social_conversations WHERE id = ? AND (user_low = ? OR user_high = ?)")
                .params(row.conversationId(), me, me).query(Long.class).single() > 0;
        if (!mine) {
            throw missingMessage();
        }
        return row;
    }

    /** Takes the words and the picture back for both members; only the sender may. */
    @Transactional
    public void recall(long me, long messageId) {
        Row row = message(me, messageId);
        if (row.senderId() != me) {
            throw new BusinessException(403, "NOT_YOURS", "Bạn chỉ thu hồi được tin nhắn của mình");
        }
        jdbc.sql("UPDATE social_messages SET recalled = TRUE, content = '', post_id = NULL WHERE id = ?")
                .param(messageId).update();
        files.attach(me, FileService.MESSAGE, messageId, List.of());
    }

    public void deleteForMe(long me, long messageId) {
        message(me, messageId);
        try {
            jdbc.sql("INSERT INTO social_deleted_messages (message_id, user_id) VALUES (?, ?)").params(messageId, me).update();
        } catch (DuplicateKeyException ignored) {
            // already gone for them
        }
    }

    // ---- what one member does with a conversation

    private void set(long conversationId, long userId, String column, Object value) {
        boolean kept = jdbc.sql("SELECT COUNT(*) FROM social_conversation_states WHERE conversation_id = ? AND user_id = ?")
                .params(conversationId, userId).query(Long.class).single() > 0;
        if (!kept) {
            try {
                jdbc.sql("INSERT INTO social_conversation_states (conversation_id, user_id) VALUES (?, ?)")
                        .params(conversationId, userId).update();
            } catch (DuplicateKeyException ignored) {
                // made by another request just now
            }
        }
        // the column names are the constants in this class, never input
        jdbc.sql("UPDATE social_conversation_states SET " + column + " = ? WHERE conversation_id = ? AND user_id = ?")
                .params(value, conversationId, userId).update();
    }

    private long newest(long conversationId) {
        return jdbc.sql("SELECT COALESCE(MAX(id), 0) FROM social_messages WHERE conversation_id = ?")
                .param(conversationId).query(Long.class).single();
    }

    @Transactional
    public void read(long me, long id) {
        talk(me, id);
        set(id, me, "read_id", newest(id));
        set(id, me, "marked_unread", false);
        notices.readMessages(me, id);
    }

    @Transactional
    public void change(long me, long id, Boolean pinned, Boolean unread, Boolean hidden) {
        talk(me, id);
        if (pinned != null) {
            set(id, me, "pinned", pinned);
        }
        if (unread != null) {
            set(id, me, "marked_unread", unread);
        }
        if (Boolean.TRUE.equals(hidden)) {
            long newest = newest(id);
            set(id, me, "hidden_id", newest);
            set(id, me, "read_id", newest);
            set(id, me, "marked_unread", false);
            notices.readMessages(me, id);
        }
    }
}
