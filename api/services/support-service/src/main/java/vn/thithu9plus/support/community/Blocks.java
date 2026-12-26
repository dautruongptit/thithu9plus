package vn.thithu9plus.support.community;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

import java.util.Collection;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/** Who has blocked whom. A block works both ways: neither sees nor reaches the other. */
@Component
public class Blocks {

    private final JdbcClient jdbc;
    private final MemberDirectory directory;

    public Blocks(JdbcClient jdbc, MemberDirectory directory) {
        this.jdbc = jdbc;
        this.directory = directory;
    }

    public boolean by(long blocker, long blocked) {
        return jdbc.sql("SELECT COUNT(*) FROM social_blocks WHERE blocker_id = ? AND blocked_id = ?")
                .params(blocker, blocked).query(Long.class).single() > 0;
    }

    public boolean between(long a, long b) {
        return by(a, b) || by(b, a);
    }

    /** Everyone this member blocked or was blocked by. */
    public Set<Long> around(long me) {
        Set<Long> ids = new HashSet<>(jdbc.sql("SELECT blocked_id FROM social_blocks WHERE blocker_id = ?")
                .param(me).query(Long.class).list());
        ids.addAll(jdbc.sql("SELECT blocker_id FROM social_blocks WHERE blocked_id = ?").param(me).query(Long.class).list());
        return ids;
    }

    /** Whose posts, answers and comments this member does not see. Administrators see everything, to moderate. */
    public Set<Long> hiddenFrom(long me) {
        Set<Long> ids = around(me);
        if (ids.isEmpty()) {
            return ids;
        }
        Member member = directory.members(List.of(me)).get(me);
        return member != null && member.admin() ? Set.of() : ids;
    }

    /** For a {@code NOT IN (:hidden)} clause, which may not be empty. */
    static Collection<Long> clause(Set<Long> hidden) {
        return hidden.isEmpty() ? List.of(-1L) : hidden;
    }
}
