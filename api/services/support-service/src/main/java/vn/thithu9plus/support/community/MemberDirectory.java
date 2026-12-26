package vn.thithu9plus.support.community;

import java.util.Collection;
import java.util.Map;
import java.util.Optional;

/** Names, pictures and account status, all owned by auth-service. */
public interface MemberDirectory {

    /** What the member chose to show to everyone; fields are null otherwise. */
    record About(String bio, String facebook, String instagram, String tiktok, String threads) {
    }

    /** May answer from a short cache. Members it cannot learn about are simply missing. */
    Map<Long, Member> members(Collection<Long> ids);

    /** Asks now. Empty when there is no such member; fails with 503 when auth-service does not answer. */
    Optional<Member> fresh(long id);

    /** The picture as a data address. */
    Optional<String> avatar(long id);

    About about(long id);
}
