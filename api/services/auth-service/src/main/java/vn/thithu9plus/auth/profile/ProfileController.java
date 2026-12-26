package vn.thithu9plus.auth.profile;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.thithu9plus.auth.auth.AccessTokens;

/** The signed-in student's optional details. */
@RestController
@RequestMapping("/api/auth/profile")
public class ProfileController {

    private final UserProfileRepository repository;
    private final AccessTokens accessTokens;

    public ProfileController(UserProfileRepository repository, AccessTokens accessTokens) {
        this.repository = repository;
        this.accessTokens = accessTokens;
    }

    @GetMapping
    public ProfileDto get(@CookieValue(name = AccessTokens.COOKIE, required = false) String token) {
        long userId = accessTokens.requireUserId(token);
        return toDto(repository.findById(userId).orElseGet(() -> new UserProfile(userId)));
    }

    @PutMapping
    public ProfileDto put(@Valid @RequestBody ProfileDto body,
                          @CookieValue(name = AccessTokens.COOKIE, required = false) String token) {
        long userId = accessTokens.requireUserId(token);
        UserProfile profile = repository.findById(userId).orElseGet(() -> new UserProfile(userId));
        profile.update(body);
        return toDto(repository.save(profile));
    }

    private static ProfileDto toDto(UserProfile p) {
        return new ProfileDto(p.getPhone(), p.getBirthDay(), p.getBirthYear(), p.getLanguage(),
                p.getBio(), p.getFacebook(), p.getInstagram(), p.getTiktok(), p.getThreads(), p.getVisibility());
    }
}
