package vn.thithu9plus.support.community;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.thithu9plus.common.exception.BusinessException;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

/** Friends, friend requests, blocking, the privacy choices that go with them, and finding members. */
@Service
public class FriendService {

    static final int REQUESTS_PER_HOUR = 20;
    static final int REQUESTS_PER_DAY = 50;
    private static final int MAX_LIST = 500;
    private static final int MAX_FOUND = 20;
    private static final Set<String> AUDIENCES = Set.of("everyone", "friends", "me");
    private static final Set<String> REQUESTERS = Set.of("everyone", "friends-of-friends", "nobody");
    private static final Views.Settings DEFAULTS = new Views.Settings("friends", "everyone", true);

    private record Pair(long requesterId, boolean accepted, Instant updatedAt) {
    }

    /** One friendship or request, seen from one side. */
    private record Tie(long otherId, long requesterId, boolean accepted, Instant at) {
    }

    private final JdbcClient jdbc;
    private final MemberDirectory directory;
    private final Blocks blocks;
    private final NoticeService notices;

    public FriendService(JdbcClient jdbc, MemberDirectory directory, Blocks blocks, NoticeService notices) {
        this.jdbc = jdbc;
        this.directory = directory;
        this.blocks = blocks;
        this.notices = notices;
    }

    private static Object[] pair(long a, long b) {
        return new Object[]{Math.min(a, b), Math.max(a, b)};
    }

    private Pair between(long a, long b) {
        return jdbc.sql("SELECT requester_id, status, updated_at FROM social_friendships WHERE user_low = ? AND user_high = ?")
                .params(pair(a, b))
                .query((rs, i) -> new Pair(rs.getLong("requester_id"), "ACCEPTED".equals(rs.getString("status")),
                        Db.time(rs, "updated_at")))
                .optional().orElse(null);
    }

    public boolean areFriends(long a, long b) {
        Pair pair = between(a, b);
        return pair != null && pair.accepted();
    }

    private List<Tie> ties(long me) {
        return jdbc.sql("""
                        SELECT user_low, user_high, requester_id, status, updated_at FROM social_friendships
                        WHERE user_low = :me OR user_high = :me ORDER BY updated_at DESC""")
                .param("me", me)
                .query((rs, i) -> new Tie(rs.getLong("user_low") == me ? rs.getLong("user_high") : rs.getLong("user_low"),
                        rs.getLong("requester_id"), "ACCEPTED".equals(rs.getString("status")), Db.time(rs, "updated_at")))
                .list();
    }

    private Set<Long> friendIds(long me) {
        Set<Long> ids = new LinkedHashSet<>();
        ties(me).stream().filter(Tie::accepted).forEach(t -> ids.add(t.otherId()));
        return ids;
    }

    /** For each of these members, the friends they share with {@code me}. */
    private Map<Long, List<Long>> mutual(long me, Collection<Long> others) {
        Map<Long, List<Long>> shared = new HashMap<>();
        Set<Long> mine = friendIds(me);
        if (mine.isEmpty() || others.isEmpty()) {
            return shared;
        }
        jdbc.sql("""
                        SELECT user_low, user_high FROM social_friendships
                        WHERE status = 'ACCEPTED' AND (user_low IN (:others) OR user_high IN (:others))""")
                .param("others", others)
                .query(rs -> {
                    long low = rs.getLong("user_low");
                    long high = rs.getLong("user_high");
                    if (others.contains(low) && mine.contains(high)) {
                        shared.computeIfAbsent(low, k -> new ArrayList<>()).add(high);
                    }
                    if (others.contains(high) && mine.contains(low)) {
                        shared.computeIfAbsent(high, k -> new ArrayList<>()).add(low);
                    }
                });
        return shared;
    }

    // ---- privacy

    private static Views.Settings settingsRow(java.sql.ResultSet rs) throws java.sql.SQLException {
        return new Views.Settings(rs.getString("friend_list"), rs.getString("friend_requests"), rs.getBoolean("suggest"));
    }

    public Views.Settings settings(long userId) {
        return jdbc.sql("SELECT friend_list, friend_requests, suggest FROM social_settings WHERE user_id = ?")
                .param(userId).query((rs, i) -> settingsRow(rs)).optional().orElse(DEFAULTS);
    }

    private Map<Long, Views.Settings> settingsOf(Collection<Long> ids) {
        Map<Long, Views.Settings> found = new HashMap<>();
        if (!ids.isEmpty()) {
            jdbc.sql("SELECT user_id, friend_list, friend_requests, suggest FROM social_settings WHERE user_id IN (:ids)")
                    .param("ids", ids)
                    .query(rs -> {
                        found.put(rs.getLong("user_id"), settingsRow(rs));
                    });
        }
        return found;
    }

    @Transactional
    public Views.Settings saveSettings(long userId, Views.Settings wanted) {
        if (wanted == null || wanted.friendList() == null || wanted.friendRequests() == null
                || !AUDIENCES.contains(wanted.friendList()) || !REQUESTERS.contains(wanted.friendRequests())) {
            throw new BusinessException(400, "INVALID_SETTING", "Lựa chọn không hợp lệ");
        }
        jdbc.sql("DELETE FROM social_settings WHERE user_id = ?").param(userId).update();
        jdbc.sql("INSERT INTO social_settings (user_id, friend_list, friend_requests, suggest) VALUES (?, ?, ?, ?)")
                .params(userId, wanted.friendList(), wanted.friendRequests(), wanted.suggest()).update();
        return wanted;
    }

    // ---- where two members stand

    private static String relation(long me, Pair pair) {
        if (pair == null) {
            return "none";
        }
        return pair.accepted() ? "friends" : pair.requesterId() == me ? "sent" : "received";
    }

    /** Why {@code me} may not send this member a friend request, or null. */
    private static String refusal(Views.Settings theirs, boolean hasMutual) {
        if ("nobody".equals(theirs.friendRequests())) {
            return "Thành viên này không nhận lời mời kết bạn";
        }
        if ("friends-of-friends".equals(theirs.friendRequests()) && !hasMutual) {
            return "Thành viên này chỉ nhận lời mời từ bạn của bạn bè";
        }
        return null;
    }

    /** What the buttons on someone's page need. A member who blocked the viewer looks like nobody. */
    public Views.Relation relationWith(long me, long other) {
        if (me == other) {
            return new Views.Relation("self", false, 0, List.of(), null);
        }
        if (blocks.between(me, other)) {
            boolean mine = blocks.by(me, other);
            return new Views.Relation("blocked", mine, 0, List.of(), "Không thể kết bạn hay nhắn tin với thành viên này");
        }
        String relation = relation(me, between(me, other));
        List<Long> shared = mutual(me, List.of(other)).getOrDefault(other, List.of());
        Map<Long, Member> members = directory.members(shared.stream().limit(3).toList());
        List<String> names = shared.stream().limit(3).map(members::get).filter(Objects::nonNull).map(Member::name).toList();
        String problem = "none".equals(relation) ? refusal(settings(other), !shared.isEmpty()) : null;
        return new Views.Relation(relation, false, shared.size(), names, problem);
    }

    // ---- lists

    private Views.Person person(Map<Long, Member> members, long id) {
        Member member = members.get(id);
        return new Views.Person(member == null ? Member.unknown(id) : member.toAuthor(), null, 0, null);
    }

    private List<Views.Person> people(List<Tie> ties, Map<Long, List<Long>> shared) {
        Map<Long, Member> members = directory.members(ties.stream().map(Tie::otherId).toList());
        return ties.stream().map(t -> {
            Views.Person person = person(members, t.otherId());
            return new Views.Person(person.member(), t.at(), shared.getOrDefault(t.otherId(), List.of()).size(), null);
        }).toList();
    }

    /** A member's friends, newest first; 403 when they keep the list to themself. */
    public List<Views.Person> friends(long me, long owner) {
        if (me != owner) {
            String audience = settings(owner).friendList();
            boolean allowed = !blocks.between(me, owner)
                    && ("everyone".equals(audience) || ("friends".equals(audience) && areFriends(me, owner)));
            if (!allowed) {
                throw new BusinessException(403, "PRIVATE_LIST", "Danh sách bạn bè này ở chế độ riêng tư");
            }
        }
        Set<Long> hidden = blocks.around(me);
        List<Tie> friends = ties(owner).stream().filter(t -> t.accepted() && !hidden.contains(t.otherId()))
                .limit(MAX_LIST).toList();
        List<Long> others = friends.stream().map(Tie::otherId).filter(id -> id != me).toList();
        return people(friends, mutual(me, others));
    }

    public Views.Requests requests(long me) {
        Set<Long> hidden = blocks.around(me);
        List<Tie> waiting = ties(me).stream().filter(t -> !t.accepted() && !hidden.contains(t.otherId()))
                .limit(MAX_LIST).toList();
        Map<Long, List<Long>> shared = mutual(me, waiting.stream().map(Tie::otherId).toList());
        return new Views.Requests(people(waiting.stream().filter(t -> t.requesterId() != me).toList(), shared),
                people(waiting.stream().filter(t -> t.requesterId() == me).toList(), shared));
    }

    public long waiting(long me) {
        Set<Long> hidden = blocks.around(me);
        return ties(me).stream().filter(t -> !t.accepted() && t.requesterId() != me && !hidden.contains(t.otherId())).count();
    }

    /** Friends of friends first, then members recently active in the community. */
    public List<Views.Person> suggestions(long me) {
        Set<Long> skip = blocks.around(me);
        skip.add(me);
        ties(me).forEach(t -> skip.add(t.otherId()));
        Set<Long> candidates = new LinkedHashSet<>();
        Set<Long> mine = friendIds(me);
        if (!mine.isEmpty()) {
            jdbc.sql("""
                            SELECT user_low, user_high FROM social_friendships
                            WHERE status = 'ACCEPTED' AND (user_low IN (:mine) OR user_high IN (:mine))""")
                    .param("mine", mine)
                    .query(rs -> {
                        candidates.add(rs.getLong("user_low"));
                        candidates.add(rs.getLong("user_high"));
                    });
        }
        candidates.addAll(jdbc.sql("SELECT author_id FROM community_posts WHERE status = 'VISIBLE' ORDER BY created_at DESC LIMIT 100")
                .query(Long.class).list());
        candidates.addAll(jdbc.sql("SELECT author_id FROM community_answers WHERE status = 'VISIBLE' ORDER BY created_at DESC LIMIT 100")
                .query(Long.class).list());
        candidates.removeAll(skip);

        Map<Long, List<Long>> shared = mutual(me, candidates);
        Map<Long, Views.Settings> theirs = settingsOf(candidates);
        List<Long> offered = candidates.stream()
                .filter(id -> {
                    Views.Settings settings = theirs.getOrDefault(id, DEFAULTS);
                    return settings.suggest() && refusal(settings, shared.containsKey(id)) == null;
                })
                .sorted(Comparator.comparingInt((Long id) -> -shared.getOrDefault(id, List.of()).size()))
                .limit(30).toList();
        Map<Long, Member> members = directory.members(offered);
        return offered.stream().filter(id -> members.containsKey(id) && members.get(id).active())
                .map(id -> {
                    int common = shared.getOrDefault(id, List.of()).size();
                    return new Views.Person(members.get(id).toAuthor(), null, common, null);
                })
                .toList();
    }

    /** Members whose name contains the words, each with where they stand with the searcher. */
    public List<Views.Person> search(long me, String words) {
        String term = words == null ? "" : words.strip();
        if (term.length() < 2 || term.length() > 50) {
            return List.of();
        }
        Set<Long> hidden = blocks.around(me);
        List<Member> found = directory.search(term, MAX_FOUND).stream()
                .filter(m -> m.id() != me && !hidden.contains(m.id())).toList();
        List<Long> ids = found.stream().map(Member::id).toList();
        Map<Long, List<Long>> shared = mutual(me, ids);
        Map<Long, Tie> mine = new HashMap<>();
        ties(me).forEach(t -> mine.put(t.otherId(), t));
        return found.stream().map(m -> {
            Tie tie = mine.get(m.id());
            String relation = tie == null ? "none" : tie.accepted() ? "friends" : tie.requesterId() == me ? "sent" : "received";
            return new Views.Person(m.toAuthor(), null, shared.getOrDefault(m.id(), List.of()).size(), relation);
        }).toList();
    }

    // ---- requests

    /** Counts this attempt, or refuses it. */
    void attempt(long userId, String kind, int perHour, int perDay) {
        Instant now = Instant.now();
        jdbc.sql("DELETE FROM social_attempts WHERE user_id = ? AND kind = ? AND created_at < ?")
                .params(userId, kind, Db.at(now.minus(Duration.ofDays(1)))).update();
        long today = jdbc.sql("SELECT COUNT(*) FROM social_attempts WHERE user_id = ? AND kind = ?")
                .params(userId, kind).query(Long.class).single();
        long hour = jdbc.sql("SELECT COUNT(*) FROM social_attempts WHERE user_id = ? AND kind = ? AND created_at > ?")
                .params(userId, kind, Db.at(now.minus(Duration.ofHours(1)))).query(Long.class).single();
        if (today >= perDay || hour >= perHour) {
            throw new BusinessException(429, "TOO_MANY", "Bạn thao tác quá nhiều, vui lòng thử lại sau");
        }
        jdbc.sql("INSERT INTO social_attempts (user_id, kind, created_at) VALUES (?, ?, ?)")
                .params(userId, kind, Db.at(now)).update();
    }

    private void requireMember(long id) {
        if (directory.fresh(id).isEmpty()) {
            throw new BusinessException(404, "MEMBER_NOT_FOUND", "Không tìm thấy thành viên này");
        }
    }

    @Transactional
    public Views.Relation request(Member me, long other) {
        if (me.id() == other) {
            throw new BusinessException(400, "OWN_ACCOUNT", "Bạn không thể tự kết bạn với mình");
        }
        requireMember(other);
        if (blocks.between(me.id(), other)) {
            throw new BusinessException(403, "BLOCKED", "Không thể kết bạn với thành viên này");
        }
        Pair existing = between(me.id(), other);
        if (existing != null) {
            throw new BusinessException(409, "ALREADY", existing.accepted() ? "Hai bạn đã là bạn bè"
                    : existing.requesterId() == me.id() ? "Bạn đã gửi lời mời rồi" : "Người này đã gửi lời mời cho bạn, hãy chấp nhận");
        }
        String problem = refusal(settings(other), mutual(me.id(), List.of(other)).containsKey(other));
        if (problem != null) {
            throw new BusinessException(403, "REFUSED", problem);
        }
        attempt(me.id(), "REQUEST", REQUESTS_PER_HOUR, REQUESTS_PER_DAY);
        var now = Db.now();
        try {
            jdbc.sql("""
                            INSERT INTO social_friendships (user_low, user_high, requester_id, status, created_at, updated_at)
                            VALUES (?, ?, ?, 'PENDING', ?, ?)""")
                    .params(Math.min(me.id(), other), Math.max(me.id(), other), me.id(), now, now).update();
        } catch (DuplicateKeyException e) {
            throw new BusinessException(409, "ALREADY", "Lời mời đã được gửi, hãy tải lại trang");
        }
        notices.pushSocial(other, me.id(), NoticeService.FRIEND_REQUEST);
        return relationWith(me.id(), other);
    }

    private void removePending(long requester, long addressee) {
        int removed = jdbc.sql("""
                        DELETE FROM social_friendships
                        WHERE user_low = ? AND user_high = ? AND status = 'PENDING' AND requester_id = ?""")
                .params(Math.min(requester, addressee), Math.max(requester, addressee), requester).update();
        if (removed == 0) {
            throw new BusinessException(404, "NO_REQUEST", "Lời mời không còn nữa");
        }
        notices.forget(addressee, requester, NoticeService.FRIEND_REQUEST);
    }

    @Transactional
    public Views.Relation cancel(long me, long other) {
        removePending(me, other);
        return relationWith(me, other);
    }

    @Transactional
    public Views.Relation decline(long me, long other) {
        removePending(other, me);
        return relationWith(me, other);
    }

    @Transactional
    public Views.Relation accept(Member me, long other) {
        int updated = jdbc.sql("""
                        UPDATE social_friendships SET status = 'ACCEPTED', updated_at = ?
                        WHERE user_low = ? AND user_high = ? AND status = 'PENDING' AND requester_id = ?""")
                .params(Db.now(), Math.min(me.id(), other), Math.max(me.id(), other), other).update();
        if (updated == 0) {
            throw new BusinessException(404, "NO_REQUEST", "Lời mời không còn nữa");
        }
        notices.forget(me.id(), other, NoticeService.FRIEND_REQUEST);
        notices.pushSocial(other, me.id(), NoticeService.FRIEND_ACCEPT);
        return relationWith(me.id(), other);
    }

    @Transactional
    public Views.Relation unfriend(long me, long other) {
        jdbc.sql("DELETE FROM social_friendships WHERE user_low = ? AND user_high = ? AND status = 'ACCEPTED'")
                .params(pair(me, other)).update();
        return relationWith(me, other);
    }

    // ---- blocking

    public List<Views.Person> blocked(long me) {
        record Line(long id, Instant at) {
        }
        List<Line> lines = jdbc.sql("SELECT blocked_id, created_at FROM social_blocks WHERE blocker_id = ? ORDER BY created_at DESC")
                .param(me).query((rs, i) -> new Line(rs.getLong("blocked_id"), Db.time(rs, "created_at"))).list();
        Map<Long, Member> members = directory.members(lines.stream().map(Line::id).toList());
        return lines.stream().map(l -> new Views.Person(person(members, l.id()).member(), l.at(), 0, null)).toList();
    }

    /** Blocking also ends the friendship and any request between the two. */
    @Transactional
    public Views.Relation block(long me, long other) {
        if (me == other) {
            throw new BusinessException(400, "OWN_ACCOUNT", "Bạn không thể chặn chính mình");
        }
        requireMember(other);
        if (!blocks.by(me, other)) {
            jdbc.sql("INSERT INTO social_blocks (blocker_id, blocked_id, created_at) VALUES (?, ?, ?)")
                    .params(me, other, Db.now()).update();
        }
        jdbc.sql("DELETE FROM social_friendships WHERE user_low = ? AND user_high = ?").params(pair(me, other)).update();
        for (String type : List.of(NoticeService.FRIEND_REQUEST, NoticeService.FRIEND_ACCEPT)) {
            notices.forget(me, other, type);
            notices.forget(other, me, type);
        }
        return relationWith(me, other);
    }

    @Transactional
    public Views.Relation unblock(long me, long other) {
        jdbc.sql("DELETE FROM social_blocks WHERE blocker_id = ? AND blocked_id = ?").params(me, other).update();
        return relationWith(me, other);
    }
}
