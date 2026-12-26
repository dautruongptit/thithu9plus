package vn.thithu9plus.support.community;

import java.time.Instant;
import java.util.List;

/** What the API answers. */
public final class Views {

    private Views() {
    }

    public record Page<T>(List<T> items, long total, int page, int size) {
    }

    public record FileView(String id, String name, String type, long size, String url) {
    }

    public record Post(long id, Member.Author author, String title, String content, List<FileView> files,
                       Instant createdAt, Instant updatedAt, long likeCount, long answerCount, boolean liked,
                       boolean saved, Long acceptedAnswerId, boolean locked) {
    }

    public record Comment(long id, Member.Author author, String content, Long parentId, Instant createdAt,
                          long likeCount, boolean liked) {
    }

    public record Answer(long id, long postId, Member.Author author, String content, List<FileView> files,
                         Instant createdAt, Instant updatedAt, long likeCount, boolean liked, boolean accepted,
                         boolean verified, Member.Author verifiedBy, List<Comment> comments) {
    }

    public record OwnAnswer(long id, long postId, String postTitle, String content, List<FileView> files,
                            Instant createdAt, long likeCount, boolean accepted, boolean verified) {
    }

    public record Top(Member.Author member, long points) {
    }

    public record Link(long id, String title) {
    }

    public record Overview(List<Top> top, List<Link> featured) {
    }

    public record Profile(Member.Author member, Instant joinedAt, long points, List<String> badges,
                          MemberDirectory.About about) {
    }

    public record Notice(long id, String message, String link, Instant createdAt, boolean unread) {
    }

    public record Feed(long unread, List<Notice> items) {
    }

    /** What a report points at. */
    public record Target(String text, Member.Author author, Long postId, boolean hidden, boolean locked, boolean exists) {
    }

    public record Report(long id, String targetType, long targetId, String reason, String description, String status,
                         Instant createdAt, Member.Author reporter, Member.Author moderator, Target target) {
    }

    public record LogEntry(long id, String action, String targetType, Member.Author moderator, Instant createdAt,
                           String text) {
    }

    // ---- friends and messages

    public record Settings(String friendList, String friendRequests, boolean suggest) {
    }

    /** {@code state}: self, none, sent, received, friends or blocked. {@code problem}: why no request can be sent. */
    public record Relation(String state, boolean blockedByMe, int mutualCount, List<String> mutualNames, String problem) {
    }

    /** A member in a list; {@code since} is when what the list is about happened. */
    public record Person(Member.Author member, Instant since, int mutualCount, String state) {
    }

    public record Requests(List<Person> received, List<Person> sent) {
    }

    public record Counts(long requests, long messages) {
    }

    public record Shared(long id, String title) {
    }

    public record Quote(long id, String text) {
    }

    /** {@code postGone}: a post was shared that the reader cannot open. */
    public record Message(long id, boolean mine, String text, FileView image, Shared post, boolean postGone,
                          Quote replyTo, boolean recalled, Instant createdAt) {
    }

    public record Conversation(long id, Member.Author other, Message last, long unread, boolean pinned,
                               boolean markedUnread) {
    }

    /**
     * One conversation and its latest messages, oldest first. {@code problem}: why nothing can be sent.
     * {@code seenId}: the newest message the other member has read.
     */
    public record Chat(long id, Member.Author other, boolean pinned, String problem, boolean blockedByMe, long seenId,
                       List<Message> messages, boolean hasMore) {
    }
}
