package vn.thithu9plus.support.community;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.thithu9plus.common.exception.BusinessException;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Answers and the comments under them. Every change returns the post's whole thread, so the page
 * needs no second request.
 */
@Service
public class ThreadService {

    private static final int MAX_ANSWERS = 200;

    private record Post(long id, long authorId, boolean locked, Long acceptedId) {
    }

    private record Row(long id, long postId, long authorId, String content, Long verifiedBy, Instant createdAt,
                       Instant updatedAt, long likes, boolean liked) {
    }

    private record Reply(long id, long answerId, long authorId, Long parentId, String content, Instant createdAt,
                         long likes, boolean liked) {
    }

    private final JdbcClient jdbc;
    private final MemberDirectory directory;
    private final FileService files;
    private final NoticeService notices;
    private final Blocks blocks;

    public ThreadService(JdbcClient jdbc, MemberDirectory directory, FileService files, NoticeService notices,
                         Blocks blocks) {
        this.blocks = blocks;
        this.jdbc = jdbc;
        this.directory = directory;
        this.files = files;
        this.notices = notices;
    }

    private Post post(long id) {
        return jdbc.sql("SELECT id, author_id, is_locked, accepted_answer_id FROM community_posts WHERE id = ? AND status = 'VISIBLE'")
                .param(id)
                .query((rs, i) -> new Post(rs.getLong("id"), rs.getLong("author_id"), rs.getBoolean("is_locked"),
                        Db.id(rs, "accepted_answer_id")))
                .optional().orElseThrow(PostService::missing);
    }

    private Post openPost(long id) {
        Post post = post(id);
        if (post.locked()) {
            throw new BusinessException(403, "LOCKED", "Thảo luận đã bị khóa");
        }
        return post;
    }

    /** Content of someone on the other side of a block is as good as gone. */
    private void requireVisible(long me, long... authors) {
        Set<Long> hidden = blocks.hiddenFrom(me);
        for (long author : authors) {
            if (hidden.contains(author)) {
                throw PostService.missing();
            }
        }
    }

    private static final String ANSWER = """
            SELECT a.id, a.post_id, a.author_id, a.content, a.verified_by, a.created_at, a.updated_at,
              (SELECT COUNT(*) FROM community_likes l WHERE l.target_type = 'ANSWER' AND l.target_id = a.id) AS likes,
              (SELECT COUNT(*) FROM community_likes l WHERE l.target_type = 'ANSWER' AND l.target_id = a.id AND l.user_id = :me) AS liked
            FROM community_answers a WHERE a.status = 'VISIBLE'""";

    private static Row row(java.sql.ResultSet rs, int i) throws java.sql.SQLException {
        return new Row(rs.getLong("id"), rs.getLong("post_id"), rs.getLong("author_id"), rs.getString("content"),
                Db.id(rs, "verified_by"), Db.time(rs, "created_at"), Db.time(rs, "updated_at"), rs.getLong("likes"),
                rs.getLong("liked") > 0);
    }

    private Row answer(long id) {
        return jdbc.sql(ANSWER + " AND a.id = :id").param("me", 0L).param("id", id).query(ThreadService::row)
                .optional().orElseThrow(() -> new BusinessException(404, "ANSWER_NOT_FOUND", "Câu trả lời không còn tồn tại"));
    }

    public List<Views.Answer> thread(long me, long postId) {
        Post post = post(postId);
        requireVisible(me, post.authorId());
        Set<Long> hidden = blocks.hiddenFrom(me);
        List<Row> answers = jdbc.sql(ANSWER + " AND a.post_id = :post AND a.author_id NOT IN (:hidden)"
                        + " ORDER BY a.created_at, a.id LIMIT " + MAX_ANSWERS)
                .param("me", me).param("post", postId).param("hidden", Blocks.clause(hidden)).query(ThreadService::row).list();
        if (answers.isEmpty()) {
            return List.of();
        }
        List<Long> answerIds = answers.stream().map(Row::id).toList();
        List<Reply> replies = jdbc.sql("""
                        SELECT c.id, c.answer_id, c.author_id, c.parent_id, c.content, c.created_at,
                          (SELECT COUNT(*) FROM community_likes l WHERE l.target_type = 'COMMENT' AND l.target_id = c.id) AS likes,
                          (SELECT COUNT(*) FROM community_likes l WHERE l.target_type = 'COMMENT' AND l.target_id = c.id AND l.user_id = :me) AS liked
                        FROM community_comments c
                        WHERE c.status = 'VISIBLE' AND c.answer_id IN (:ids) AND c.author_id NOT IN (:hidden)
                        ORDER BY c.created_at, c.id""")
                .param("me", me).param("ids", answerIds).param("hidden", Blocks.clause(hidden))
                .query((rs, i) -> new Reply(rs.getLong("id"), rs.getLong("answer_id"), rs.getLong("author_id"),
                        Db.id(rs, "parent_id"), rs.getString("content"), Db.time(rs, "created_at"), rs.getLong("likes"),
                        rs.getLong("liked") > 0))
                .list();

        Set<Long> people = new HashSet<>();
        answers.forEach(a -> {
            people.add(a.authorId());
            if (a.verifiedBy() != null) {
                people.add(a.verifiedBy());
            }
        });
        replies.forEach(r -> people.add(r.authorId()));
        Map<Long, Member> members = directory.members(people);

        // a reply whose parent was removed stays in the thread, at the top level
        Set<Long> shown = new HashSet<>(replies.stream().map(Reply::id).toList());
        Map<Long, List<Views.Comment>> comments = new HashMap<>();
        for (Reply r : replies) {
            comments.computeIfAbsent(r.answerId(), k -> new ArrayList<>()).add(new Views.Comment(r.id(),
                    author(members, r.authorId()), r.content(),
                    r.parentId() != null && shown.contains(r.parentId()) ? r.parentId() : null,
                    r.createdAt(), r.likes(), r.liked()));
        }
        Map<Long, List<Views.FileView>> attached = files.forTargets("ANSWER", answerIds);
        return answers.stream().map(a -> new Views.Answer(a.id(), a.postId(), author(members, a.authorId()), a.content(),
                attached.getOrDefault(a.id(), List.of()), a.createdAt(), a.updatedAt(), a.likes(), a.liked(),
                post.acceptedId() != null && post.acceptedId() == a.id(), a.verifiedBy() != null,
                a.verifiedBy() == null ? null : author(members, a.verifiedBy()),
                comments.getOrDefault(a.id(), List.of()))).toList();
    }

    private static Member.Author author(Map<Long, Member> members, long id) {
        Member member = members.get(id);
        return member == null ? Member.unknown(id) : member.toAuthor();
    }

    private static String answerText(String raw) {
        return Text.required(raw, 10, Text.MAX_POST, "Câu trả lời");
    }

    @Transactional
    public List<Views.Answer> create(Member me, long postId, String raw, List<Long> fileIds) {
        Post post = openPost(postId);
        requireVisible(me.id(), post.authorId());
        String text = answerText(raw);
        var now = Db.now();
        GeneratedKeyHolder key = new GeneratedKeyHolder();
        jdbc.sql("INSERT INTO community_answers (post_id, author_id, content, created_at, updated_at) VALUES (?, ?, ?, ?, ?)")
                .params(postId, me.id(), text, now, now).update(key, "id");
        files.attach(me.id(), "ANSWER", key.getKey().longValue(), fileIds);
        notices.push(post.authorId(), me.id(), NoticeService.ANSWER, postId);
        return thread(me.id(), postId);
    }

    private Row ownAnswer(Member me, long answerId) {
        Row answer = answer(answerId);
        if (answer.authorId() != me.id()) {
            throw new BusinessException(403, "NOT_YOURS", "Bạn chỉ sửa hoặc xóa được câu trả lời của mình");
        }
        return answer;
    }

    @Transactional
    public List<Views.Answer> update(Member me, long answerId, String raw, List<Long> fileIds) {
        Row answer = ownAnswer(me, answerId);
        openPost(answer.postId());
        String text = answerText(raw);
        List<String> before = fileIds(answerId);
        files.attach(me.id(), "ANSWER", answerId, fileIds);
        // the teacher checked the old words and pictures, not these
        boolean changed = !text.equals(answer.content()) || !before.equals(fileIds(answerId));
        jdbc.sql(changed
                        ? "UPDATE community_answers SET content = ?, updated_at = ?, verified_by = NULL WHERE id = ?"
                        : "UPDATE community_answers SET content = ?, updated_at = ? WHERE id = ?")
                .params(text, Db.now(), answerId).update();
        return thread(me.id(), answer.postId());
    }

    private List<String> fileIds(long answerId) {
        return files.forTargets("ANSWER", List.of(answerId)).getOrDefault(answerId, List.of()).stream()
                .map(Views.FileView::id).toList();
    }

    @Transactional
    public List<Views.Answer> delete(Member me, long answerId) {
        Row answer = ownAnswer(me, answerId);
        post(answer.postId());
        jdbc.sql("UPDATE community_answers SET status = 'DELETED' WHERE id = ?").param(answerId).update();
        return thread(me.id(), answer.postId());
    }

    @Transactional
    public List<Views.Answer> like(Member me, long answerId, boolean on) {
        Row answer = answer(answerId);
        requireVisible(me.id(), post(answer.postId()).authorId(), answer.authorId());
        if (on && answer.authorId() == me.id()) {
            throw new BusinessException(400, "OWN_CONTENT", "Bạn không thể tự thích câu trả lời của mình");
        }
        if (Likes.set(jdbc, "ANSWER", answerId, me.id(), on) && on) {
            notices.push(answer.authorId(), me.id(), NoticeService.LIKE_ANSWER, answer.postId());
        }
        return thread(me.id(), answer.postId());
    }

    /** Only the asker chooses; choosing another replaces the first. */
    @Transactional
    public List<Views.Answer> accept(Member me, long answerId, boolean on) {
        Row answer = answer(answerId);
        Post post = openPost(answer.postId());
        requireVisible(me.id(), post.authorId(), answer.authorId());
        if (post.authorId() != me.id()) {
            throw new BusinessException(403, "NOT_YOURS", "Chỉ người đăng bài được chấp nhận câu trả lời");
        }
        boolean isAccepted = post.acceptedId() != null && post.acceptedId() == answerId;
        if (on != isAccepted) {
            jdbc.sql("UPDATE community_posts SET accepted_answer_id = ? WHERE id = ?")
                    .params(on ? answerId : null, post.id()).update();
            if (on) {
                notices.push(answer.authorId(), me.id(), NoticeService.ACCEPTED, post.id());
            }
        }
        return thread(me.id(), post.id());
    }

    @Transactional
    public List<Views.Answer> verify(Member me, long answerId, boolean on) {
        if (!me.mayVerify()) {
            throw new BusinessException(403, "FORBIDDEN", "Chỉ giáo viên hoặc quản trị viên được xác minh");
        }
        Row answer = answer(answerId);
        requireVisible(me.id(), post(answer.postId()).authorId(), answer.authorId());
        if (answer.authorId() == me.id()) {
            throw new BusinessException(400, "OWN_CONTENT", "Bạn không thể tự xác minh câu trả lời của mình");
        }
        if (on != (answer.verifiedBy() != null)) {
            jdbc.sql("UPDATE community_answers SET verified_by = ? WHERE id = ?").params(on ? me.id() : null, answerId).update();
            if (on) {
                notices.push(answer.authorId(), me.id(), NoticeService.VERIFIED, answer.postId());
            }
        }
        return thread(me.id(), answer.postId());
    }

    private record Comment(long id, long answerId, long authorId, Long parentId) {
    }

    private Comment comment(long id) {
        return jdbc.sql("SELECT id, answer_id, author_id, parent_id FROM community_comments WHERE id = ? AND status = 'VISIBLE'")
                .param(id)
                .query((rs, i) -> new Comment(rs.getLong("id"), rs.getLong("answer_id"), rs.getLong("author_id"), Db.id(rs, "parent_id")))
                .optional().orElseThrow(() -> new BusinessException(404, "COMMENT_NOT_FOUND", "Bình luận không còn tồn tại"));
    }

    private static String commentText(String raw) {
        return Text.required(raw, 1, 600, "Bình luận");
    }

    /** Replies are one level deep: answering a reply joins the same thread. */
    @Transactional
    public List<Views.Answer> reply(Member me, long answerId, String raw, Long parentId) {
        Row answer = answer(answerId);
        Post post = openPost(answer.postId());
        String text = commentText(raw);
        Comment parent = parentId == null ? null : comment(parentId);
        requireVisible(me.id(), post.authorId(), answer.authorId(), parent == null ? me.id() : parent.authorId());
        if (parent != null && parent.answerId() != answerId) {
            throw new BusinessException(400, "WRONG_PARENT", "Bình luận được trả lời không thuộc câu trả lời này");
        }
        Long top = parent == null ? null : parent.parentId() != null ? parent.parentId() : parent.id();
        jdbc.sql("INSERT INTO community_comments (answer_id, author_id, parent_id, content, created_at) VALUES (?, ?, ?, ?, ?)")
                .params(answerId, me.id(), top, text, Db.now()).update();
        if (parent != null) {
            notices.push(parent.authorId(), me.id(), NoticeService.REPLY, post.id());
        }
        if (parent == null || parent.authorId() != answer.authorId()) {
            notices.push(answer.authorId(), me.id(), NoticeService.COMMENT, post.id());
        }
        // whoever posted hears of talk under other people's answers too
        if (post.authorId() != answer.authorId() && (parent == null || post.authorId() != parent.authorId())) {
            notices.push(post.authorId(), me.id(), NoticeService.THREAD, post.id());
        }
        return thread(me.id(), post.id());
    }

    private Comment ownComment(Member me, long id) {
        Comment comment = comment(id);
        if (comment.authorId() != me.id()) {
            throw new BusinessException(403, "NOT_YOURS", "Bạn chỉ sửa hoặc xóa được bình luận của mình");
        }
        return comment;
    }

    @Transactional
    public List<Views.Answer> editComment(Member me, long id, String raw) {
        Row answer = answer(ownComment(me, id).answerId());
        openPost(answer.postId());
        jdbc.sql("UPDATE community_comments SET content = ? WHERE id = ?").params(commentText(raw), id).update();
        return thread(me.id(), answer.postId());
    }

    @Transactional
    public List<Views.Answer> deleteComment(Member me, long id) {
        Row answer = answer(ownComment(me, id).answerId());
        post(answer.postId());
        jdbc.sql("UPDATE community_comments SET status = 'DELETED' WHERE id = ?").param(id).update();
        return thread(me.id(), answer.postId());
    }

    @Transactional
    public List<Views.Answer> likeComment(Member me, long id, boolean on) {
        Comment comment = comment(id);
        Row answer = answer(comment.answerId());
        requireVisible(me.id(), post(answer.postId()).authorId(), answer.authorId(), comment.authorId());
        if (on && comment.authorId() == me.id()) {
            throw new BusinessException(400, "OWN_CONTENT", "Bạn không thể tự thích bình luận của mình");
        }
        Likes.set(jdbc, "COMMENT", id, me.id(), on);
        return thread(me.id(), answer.postId());
    }

    /** The member's own answers, newest first, under posts that can still be opened. */
    public Views.Page<Views.OwnAnswer> own(long me, int page, int size) {
        int limit = Math.max(1, Math.min(size, 100));
        int from = Math.max(0, page);
        String where = """
                FROM community_answers a JOIN community_posts p ON p.id = a.post_id
                WHERE a.author_id = :me AND a.status = 'VISIBLE' AND p.status = 'VISIBLE'
                  AND p.author_id NOT IN (:hidden)""";
        var hidden = Blocks.clause(blocks.hiddenFrom(me));
        long total = jdbc.sql("SELECT COUNT(*) " + where).param("me", me).param("hidden", hidden).query(Long.class).single();
        record Mine(long id, long postId, String post, String content, Instant createdAt, long likes, boolean accepted, boolean verified) {
        }
        List<Mine> rows = jdbc.sql("""
                        SELECT a.id, a.post_id, p.content AS post_content, a.content, a.created_at, a.verified_by,
                          p.accepted_answer_id,
                          (SELECT COUNT(*) FROM community_likes l WHERE l.target_type = 'ANSWER' AND l.target_id = a.id) AS likes
                        """ + where + " ORDER BY a.created_at DESC, a.id DESC LIMIT :size OFFSET :offset")
                .param("me", me).param("hidden", hidden).param("size", limit).param("offset", (long) from * limit)
                .query((rs, i) -> new Mine(rs.getLong("id"), rs.getLong("post_id"), rs.getString("post_content"),
                        rs.getString("content"), Db.time(rs, "created_at"), rs.getLong("likes"),
                        rs.getLong("accepted_answer_id") == rs.getLong("id"), Db.id(rs, "verified_by") != null))
                .list();
        Map<Long, List<Views.FileView>> attached = files.forTargets("ANSWER", rows.stream().map(Mine::id).toList());
        return new Views.Page<>(rows.stream().map(r -> new Views.OwnAnswer(r.id(), r.postId(), Text.headline(r.post()),
                r.content(), attached.getOrDefault(r.id(), List.of()), r.createdAt(), r.likes(), r.accepted(), r.verified())).toList(),
                total, from, limit);
    }
}
