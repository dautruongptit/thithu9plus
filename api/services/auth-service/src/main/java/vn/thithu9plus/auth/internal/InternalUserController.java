package vn.thithu9plus.auth.internal;

import org.springframework.data.domain.PageRequest;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.thithu9plus.auth.profile.UserAvatar;
import vn.thithu9plus.auth.profile.UserAvatarRepository;
import vn.thithu9plus.auth.profile.UserProfile;
import vn.thithu9plus.auth.profile.UserProfileRepository;
import vn.thithu9plus.auth.user.Role;
import vn.thithu9plus.auth.user.User;
import vn.thithu9plus.auth.user.UserRepository;

import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * What other services may know about members. Guarded by x-internal-token (InternalTokenFilter) and
 * never forwarded by the gateway. No email or phone number ever leaves through here; the birth date only
 * for those the member chose.
 */
@RestController
@RequestMapping("/internal/users")
public class InternalUserController {

    public record Member(long id, String name, String role, String status, Instant joinedAt, boolean hasAvatar) {
    }

    /** {@code image} is a data address, or null. */
    public record Picture(String image) {
    }

    /** The bio is for every member; links and birth date are null unless the viewer is among those chosen. */
    public record About(String bio, String facebook, String instagram, String tiktok, String threads, String birthDate) {
    }

    private static final About NOTHING = new About(null, null, null, null, null, null);

    private final UserRepository users;
    private final UserAvatarRepository avatars;
    private final UserProfileRepository profiles;

    public InternalUserController(UserRepository users, UserAvatarRepository avatars, UserProfileRepository profiles) {
        this.users = users;
        this.avatars = avatars;
        this.profiles = profiles;
    }

    @GetMapping
    public List<Member> members(@RequestParam List<Long> ids) {
        return describe(users.findAllById(ids.stream().limit(500).toList()));
    }

    /**
     * Active members whose name contains the words. Names holding an address are left out altogether, so
     * that nobody can find out whose address is whose.
     */
    @GetMapping("/search")
    public List<Member> search(@RequestParam String q, @RequestParam(defaultValue = "20") int limit) {
        String words = q.strip();
        if (words.length() < 2 || words.length() > 50 || words.contains("@")) {
            return List.of();
        }
        List<User> found = users.searchByName(words, PageRequest.of(0, Math.max(1, Math.min(limit, 50))));
        return describe(found).stream().filter(m -> "ACTIVE".equals(m.status())).toList();
    }

    private List<Member> describe(List<User> found) {
        if (found.isEmpty()) {
            return List.of();
        }
        Set<Long> pictured = new HashSet<>(users.idsWithAvatar(found.stream().map(User::getId).toList()));
        Instant now = Instant.now();
        return found.stream()
                .map(u -> new Member(u.getId(), publicName(u), u.getRole().name(), u.effectiveStatus(now).name(),
                        u.getCreatedAt(), pictured.contains(u.getId())))
                .toList();
    }

    @GetMapping("/{id}/avatar")
    public Picture avatar(@PathVariable long id) {
        return new Picture(avatars.findById(id).map(UserAvatar::getImage).orElse(null));
    }

    @GetMapping("/{id}/about")
    public About about(@PathVariable long id, @RequestParam(defaultValue = "false") boolean friend) {
        return profiles.findById(id).map(p -> {
            boolean chosen = "PUBLIC".equals(p.getVisibility()) || (friend && "FRIENDS".equals(p.getVisibility()));
            return chosen
                    ? new About(p.getBio(), p.getFacebook(), p.getInstagram(), p.getTiktok(), p.getThreads(), birthDate(p))
                    : new About(p.getBio(), null, null, null, null, null);
        }).orElse(NOTHING);
    }

    /** dd/MM/yyyy, or dd/MM when no year was given. */
    private static String birthDate(UserProfile p) {
        if (p.getBirthDay() == null) {
            return null;
        }
        return p.getBirthYear() == null ? p.getBirthDay() : p.getBirthDay() + "/" + p.getBirthYear();
    }

    /** Some accounts carry an address as their name; that must not be shown to other members. */
    static String publicName(User user) {
        String name = user.getName() == null ? "" : user.getName().strip();
        if (!name.isEmpty() && !name.contains("@")) {
            return name;
        }
        return user.getRole() == Role.ADMIN ? "Quản trị viên" : "Thành viên";
    }
}
