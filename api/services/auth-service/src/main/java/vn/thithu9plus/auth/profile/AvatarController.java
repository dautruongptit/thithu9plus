package vn.thithu9plus.auth.profile;

import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.thithu9plus.auth.auth.AccessTokens;

/** The signed-in student's own picture. */
@RestController
@RequestMapping("/api/auth/avatar")
public class AvatarController {

    /** {@code image} is a data address, or null when there is no picture. */
    public record Avatar(String image) {
    }

    private final UserAvatarRepository repository;
    private final AccessTokens accessTokens;

    public AvatarController(UserAvatarRepository repository, AccessTokens accessTokens) {
        this.repository = repository;
        this.accessTokens = accessTokens;
    }

    @GetMapping
    public Avatar get(@CookieValue(name = AccessTokens.COOKIE, required = false) String token) {
        return new Avatar(repository.findById(accessTokens.requireUserId(token)).map(UserAvatar::getImage).orElse(null));
    }

    @PutMapping
    public Avatar put(@RequestBody Avatar body,
                      @CookieValue(name = AccessTokens.COOKIE, required = false) String token) {
        long userId = accessTokens.requireUserId(token);
        return new Avatar(repository.save(new UserAvatar(userId, AvatarImage.check(body.image()))).getImage());
    }

    @DeleteMapping
    public Avatar delete(@CookieValue(name = AccessTokens.COOKIE, required = false) String token) {
        long userId = accessTokens.requireUserId(token);
        repository.findById(userId).ifPresent(repository::delete);
        return new Avatar(null);
    }
}
