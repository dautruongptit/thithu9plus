package vn.thithu9plus.support.community;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import vn.thithu9plus.common.exception.BusinessException;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * Points and badges are worked out from the content, so they can never drift from it. Posting alone
 * earns nothing: only answers that others found useful.
 */
@Service
public class ReputationService {

    private static final int PER_LIKE = 2;
    private static final int POPULAR_AT = 10;
    private static final int POPULAR_BONUS = 15;
    private static final int ACCEPTED = 25;
    private static final int VERIFIED = 30;
    private static final int TOP = 5;

    private record Score(long userId, long points) {
    }

    /** One line for each answer under a visible post. */
    private static final String ANSWERS = """
            SELECT a.author_id,
              (SELECT COUNT(*) FROM community_likes l WHERE l.target_type = 'ANSWER' AND l.target_id = a.id) AS likes,
              CASE WHEN p.accepted_answer_id = a.id THEN 1 ELSE 0 END AS accepted,
              CASE WHEN a.verified_by IS NOT NULL THEN 1 ELSE 0 END AS verified
            FROM community_answers a JOIN community_posts p ON p.id = a.post_id
            WHERE a.status = 'VISIBLE' AND p.status = 'VISIBLE'""";

    private static final String POINTS = "SUM(t.likes) * " + PER_LIKE
            + " + SUM(CASE WHEN t.likes >= " + POPULAR_AT + " THEN " + POPULAR_BONUS + " ELSE 0 END)"
            + " + SUM(t.accepted) * " + ACCEPTED + " + SUM(t.verified) * " + VERIFIED;

    private final JdbcClient jdbc;
    private final MemberDirectory directory;
    private final Blocks blocks;
    private final FriendService friends;

    public ReputationService(JdbcClient jdbc, MemberDirectory directory, Blocks blocks, FriendService friends) {
        this.blocks = blocks;
        this.friends = friends;
        this.jdbc = jdbc;
        this.directory = directory;
    }

    private List<Score> best() {
        return jdbc.sql("SELECT t.author_id, " + POINTS + " AS points FROM (" + ANSWERS + ") t"
                        + " GROUP BY t.author_id HAVING " + POINTS + " > 0 ORDER BY points DESC, t.author_id LIMIT " + TOP)
                .query((rs, i) -> new Score(rs.getLong("author_id"), rs.getLong("points")))
                .list();
    }

    public List<Views.Top> top(long me) {
        var hidden = blocks.hiddenFrom(me);
        List<Score> scores = best().stream().filter(s -> !hidden.contains(s.userId())).toList();
        Map<Long, Member> members = directory.members(scores.stream().map(Score::userId).toList());
        return scores.stream().filter(s -> members.containsKey(s.userId()))
                .map(s -> new Views.Top(members.get(s.userId()).toAuthor(), s.points())).toList();
    }

    /** Someone who blocked the viewer is not there for them. */
    public Views.Profile profile(long me, long id) {
        Member member = directory.members(List.of(id)).get(id);
        if (member == null || (blocks.by(id, me) && blocks.hiddenFrom(me).contains(id))) {
            throw new BusinessException(404, "MEMBER_NOT_FOUND", "Không tìm thấy thành viên này");
        }
        record Totals(long answers, long likes, long points) {
        }
        Totals totals = jdbc.sql("SELECT COUNT(*) AS answers, COALESCE(SUM(t.likes), 0) AS likes, COALESCE(" + POINTS
                        + ", 0) AS points FROM (" + ANSWERS + " AND a.author_id = ?) t")
                .param(id)
                .query((rs, i) -> new Totals(rs.getLong("answers"), rs.getLong("likes"), rs.getLong("points")))
                .single();
        long posts = jdbc.sql("SELECT COUNT(*) FROM community_posts WHERE author_id = ? AND status = 'VISIBLE'")
                .param(id).query(Long.class).single();

        List<String> badges = new ArrayList<>();
        if (member.joinedAt() != null && member.joinedAt().isAfter(Instant.now().minus(Duration.ofDays(30)))) {
            badges.add("new");
        }
        if (totals.answers() >= 5) {
            badges.add("solver");
        }
        if (totals.answers() + posts >= 15) {
            badges.add("contributor");
        }
        if (totals.likes() >= 20) {
            badges.add("helpful");
        }
        if (best().stream().anyMatch(s -> s.userId() == id)) {
            badges.add("top");
        }
        // after a block the page only says who it is, so that it can be undone
        MemberDirectory.About about = blocks.between(me, id) ? new MemberDirectory.About(null, null, null, null, null, null)
                : directory.about(id, me == id || friends.areFriends(me, id));
        return new Views.Profile(member.toAuthor(), member.joinedAt(), totals.points(), badges, about);
    }
}
