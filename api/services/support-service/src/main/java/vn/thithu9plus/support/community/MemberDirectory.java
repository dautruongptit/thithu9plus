package vn.thithu9plus.support.community;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/** Names, pictures and account status, all owned by auth-service. */
public interface MemberDirectory {

    /** The bio is for every member; links and birth date are null unless the viewer is among those chosen. */
    record About(String bio, String facebook, String instagram, String tiktok, String threads, String birthDate) {
    }

    /** May answer from a short cache. Members it cannot learn about are simply missing. */
    Map<Long, Member> members(Collection<Long> ids);

    /** Asks now. Empty when there is no such member; fails with 503 when auth-service does not answer. */
    Optional<Member> fresh(long id);

    /** The picture as a data address. */
    Optional<String> avatar(long id);

    /** {@code friend}: the viewer is a friend, so what is shown to friends is included. */
    About about(long id, boolean friend);

    /** Active members whose name contains the words; fails with 503 when auth-service does not answer. */
    List<Member> search(String words, int limit);
}
