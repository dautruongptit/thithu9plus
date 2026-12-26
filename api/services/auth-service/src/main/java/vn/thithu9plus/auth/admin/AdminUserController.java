package vn.thithu9plus.auth.admin;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.thithu9plus.auth.auth.AccessTokens;
import vn.thithu9plus.auth.user.UserStatus;

/** Administrators only; anybody else gets 403. */
@RestController
@RequestMapping("/api/auth/admin/users")
public class AdminUserController {

    private final AdminUserService service;
    private final AccessTokens accessTokens;

    public AdminUserController(AdminUserService service, AccessTokens accessTokens) {
        this.service = service;
        this.accessTokens = accessTokens;
    }

    @GetMapping
    public AdminUserService.Page list(@RequestParam(required = false) String q,
                                      @RequestParam(required = false) UserStatus status,
                                      @RequestParam(defaultValue = "0") int page,
                                      @RequestParam(defaultValue = "20") int size,
                                      @CookieValue(name = AccessTokens.COOKIE, required = false) String token) {
        accessTokens.requireAdminId(token);
        return service.list(q, status, page, size);
    }

    @PutMapping("/{id}/status")
    public AdminUser setStatus(@PathVariable long id, @Valid @RequestBody UserStatusRequest req,
                               @CookieValue(name = AccessTokens.COOKIE, required = false) String token) {
        return service.setStatus(accessTokens.requireAdminId(token), id, req);
    }
}
