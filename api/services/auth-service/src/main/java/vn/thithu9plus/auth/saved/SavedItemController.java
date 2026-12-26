package vn.thithu9plus.auth.saved;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.thithu9plus.auth.auth.AccessTokens;

/** What the signed-in student bookmarked. {@code kind} is "documents" or "schools". */
@RestController
@RequestMapping("/api/auth/saved")
public class SavedItemController {

    private final SavedItemService service;
    private final AccessTokens accessTokens;

    public SavedItemController(SavedItemService service, AccessTokens accessTokens) {
        this.service = service;
        this.accessTokens = accessTokens;
    }

    @GetMapping
    public SavedItemsResponse list(@CookieValue(name = AccessTokens.COOKIE, required = false) String token) {
        return service.list(accessTokens.requireUserId(token));
    }

    @PutMapping("/{kind}/{key}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void save(@PathVariable String kind, @PathVariable String key,
                     @CookieValue(name = AccessTokens.COOKIE, required = false) String token) {
        service.save(accessTokens.requireUserId(token), kind, key);
    }

    @DeleteMapping("/{kind}/{key}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void remove(@PathVariable String kind, @PathVariable String key,
                       @CookieValue(name = AccessTokens.COOKIE, required = false) String token) {
        service.remove(accessTokens.requireUserId(token), kind, key);
    }
}
