package vn.thithu9plus.auth.notice;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.thithu9plus.auth.auth.AccessTokens;

@RestController
@RequestMapping("/api/auth/notifications")
public class NotificationController {

    private final NotificationService service;
    private final AccessTokens accessTokens;

    public NotificationController(NotificationService service, AccessTokens accessTokens) {
        this.service = service;
        this.accessTokens = accessTokens;
    }

    @GetMapping
    public NotificationService.Feed feed(@CookieValue(name = AccessTokens.COOKIE, required = false) String token) {
        return service.feed(accessTokens.requireUserId(token));
    }

    @PostMapping("/read")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void read(@CookieValue(name = AccessTokens.COOKIE, required = false) String token) {
        service.markRead(accessTokens.requireUserId(token));
    }
}
