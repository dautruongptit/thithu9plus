package vn.thithu9plus.auth.auth;

import io.jsonwebtoken.Claims;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import vn.thithu9plus.auth.notice.NotificationService;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.thithu9plus.auth.auth.AuthService.AuthTokens;
import vn.thithu9plus.auth.auth.dto.ChangeEmailRequest;
import vn.thithu9plus.auth.auth.dto.ChangePasswordRequest;
import vn.thithu9plus.auth.auth.dto.ChangeUsernameRequest;
import vn.thithu9plus.auth.auth.dto.ForgotPasswordRequest;
import vn.thithu9plus.auth.auth.dto.LoginRequest;
import vn.thithu9plus.auth.auth.dto.RegisterRequest;
import vn.thithu9plus.auth.auth.dto.ResetPasswordRequest;
import vn.thithu9plus.auth.auth.dto.UpdateProfileRequest;
import vn.thithu9plus.auth.auth.dto.UserResponse;
import vn.thithu9plus.auth.reset.PasswordResetService;

import java.time.Duration;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private static final String ACCESS_COOKIE = AccessTokens.COOKIE;
    private static final String REFRESH_COOKIE = "refresh_token";

    private final AuthService authService;
    private final PasswordResetService passwordResetService;
    private final AccessTokens accessTokens;
    private final NotificationService notifications;
    private final boolean cookieSecure;
    private final long accessTtlMs;
    private final long refreshTtlMs;

    public AuthController(AuthService authService,
                         PasswordResetService passwordResetService,
                         AccessTokens accessTokens,
                         @Value("${app.cookie.secure:false}") boolean cookieSecure,
                         @Value("${app.jwt.access-ttl-ms}") long accessTtlMs,
                         @Value("${app.jwt.refresh-ttl-ms}") long refreshTtlMs,
                          NotificationService notifications) {
        this.notifications = notifications;
        this.authService = authService;
        this.passwordResetService = passwordResetService;
        this.accessTokens = accessTokens;
        this.cookieSecure = cookieSecure;
        this.accessTtlMs = accessTtlMs;
        this.refreshTtlMs = refreshTtlMs;
    }

    @PostMapping("/register")
    public ResponseEntity<UserResponse> register(@Valid @RequestBody RegisterRequest req) {
        authService.register(req);
        // Registering also signs in, so the next request is not rejected.
        return withAuthCookies(HttpStatus.CREATED, authService.login(new LoginRequest(req.email(), req.password())));
    }

    /** Same answer whether or not the address has an account. */
    @PostMapping("/forgot-password")
    public Map<String, String> forgotPassword(@Valid @RequestBody ForgotPasswordRequest req) {
        passwordResetService.requestByEmail(req.email().trim());
        return Map.of("message", "Nếu email này có tài khoản, liên kết đặt lại mật khẩu sẽ được gửi trong vài phút.");
    }

    @PostMapping("/reset-password")
    public Map<String, String> resetPassword(@Valid @RequestBody ResetPasswordRequest req) {
        passwordResetService.reset(req.token(), req.password());
        return Map.of("message", "Đã đổi mật khẩu. Hãy đăng nhập bằng mật khẩu mới.");
    }

    /** For students who cannot receive email: the administrator passes the link on. */
    @PostMapping("/admin/reset-link")
    public Map<String, String> resetLink(@Valid @RequestBody ForgotPasswordRequest req,
                                         @CookieValue(name = ACCESS_COOKIE, required = false) String accessToken) {
        accessTokens.requireAdminId(accessToken);
        return Map.of("path", passwordResetService.createLink(req.email().trim()));
    }

    @PostMapping("/login")
    public ResponseEntity<UserResponse> login(@Valid @RequestBody LoginRequest req,
                                              @RequestHeader(name = HttpHeaders.USER_AGENT, required = false) String userAgent) {
        AuthTokens tokens = authService.login(req);
        notifications.signedIn(tokens.user().id(), userAgent);
        return withAuthCookies(HttpStatus.OK, tokens);
    }

    @PostMapping("/refresh")
    public ResponseEntity<UserResponse> refresh(@CookieValue(name = REFRESH_COOKIE, required = false) String refreshToken) {
        return withAuthCookies(HttpStatus.OK, authService.refresh(refreshToken));
    }

    @PostMapping("/logout")
    public ResponseEntity<Map<String, String>> logout(@CookieValue(name = REFRESH_COOKIE, required = false) String refreshToken) {
        authService.logout(refreshToken);
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, clearCookie(ACCESS_COOKIE).toString())
                .header(HttpHeaders.SET_COOKIE, clearCookie(REFRESH_COOKIE).toString())
                .body(Map.of("message", "Đã đăng xuất"));
    }

    @GetMapping("/me")
    public ResponseEntity<UserResponse> me(@CookieValue(name = ACCESS_COOKIE, required = false) String accessToken) {
        return ResponseEntity.ok(authService.me(accessTokens.requireUserId(accessToken)));
    }

    @PutMapping("/me")
    public ResponseEntity<UserResponse> rename(@Valid @RequestBody UpdateProfileRequest req,
                                               @CookieValue(name = ACCESS_COOKIE, required = false) String accessToken,
                                               @CookieValue(name = REFRESH_COOKIE, required = false) String refreshToken) {
        return withAuthCookies(HttpStatus.OK, authService.rename(accessTokens.requireUserId(accessToken), req.name(), refreshToken));
    }

    /** Signs every device out, then signs this one in again under the new address. */
    @PutMapping("/me/email")
    public ResponseEntity<UserResponse> changeEmail(@Valid @RequestBody ChangeEmailRequest req,
                                                    @CookieValue(name = ACCESS_COOKIE, required = false) String accessToken) {
        String email = req.email().trim();
        passwordResetService.changeEmail(accessTokens.requireUserId(accessToken), req.currentPassword(), email);
        return withAuthCookies(HttpStatus.OK, authService.login(new LoginRequest(email, req.currentPassword())));
    }

    @PutMapping("/me/username")
    public UserResponse changeUsername(@Valid @RequestBody ChangeUsernameRequest req,
                                       @CookieValue(name = ACCESS_COOKIE, required = false) String accessToken) {
        return authService.changeUsername(accessTokens.requireUserId(accessToken), req.currentPassword(), req.username());
    }

    /** Signs every device out, then signs this one in again with the new password. */
    @PostMapping("/change-password")
    public ResponseEntity<UserResponse> changePassword(@Valid @RequestBody ChangePasswordRequest req,
                                                       @CookieValue(name = ACCESS_COOKIE, required = false) String accessToken) {
        Claims claims = accessTokens.require(accessToken);
        passwordResetService.changeOwn(AccessTokens.userId(claims), req.currentPassword(), req.newPassword());
        return withAuthCookies(HttpStatus.OK,
                authService.login(new LoginRequest((String) claims.get("email"), req.newPassword())));
    }

    private ResponseEntity<UserResponse> withAuthCookies(HttpStatus status, AuthTokens tokens) {
        return ResponseEntity.status(status)
                .header(HttpHeaders.SET_COOKIE, buildCookie(ACCESS_COOKIE, tokens.accessToken(), accessTtlMs).toString())
                .header(HttpHeaders.SET_COOKIE, buildCookie(REFRESH_COOKIE, tokens.refreshToken(), refreshTtlMs).toString())
                .body(tokens.user());
    }

    private ResponseCookie buildCookie(String name, String value, long ttlMs) {
        return ResponseCookie.from(name, value)
                .httpOnly(true)
                .secure(cookieSecure)
                .path("/")
                .sameSite("Lax")
                .maxAge(Duration.ofMillis(ttlMs))
                .build();
    }

    private ResponseCookie clearCookie(String name) {
        return ResponseCookie.from(name, "")
                .httpOnly(true)
                .secure(cookieSecure)
                .path("/")
                .sameSite("Lax")
                .maxAge(0)
                .build();
    }
}
