package vn.thithu9plus.auth.auth;

import io.jsonwebtoken.Claims;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import vn.thithu9plus.auth.auth.AuthService.AuthTokens;
import vn.thithu9plus.auth.auth.dto.LoginRequest;
import vn.thithu9plus.auth.auth.dto.RegisterRequest;
import vn.thithu9plus.auth.auth.dto.UserResponse;
import vn.thithu9plus.common.exception.BusinessException;
import vn.thithu9plus.common.security.JwtUtil;

import java.time.Duration;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private static final String ACCESS_COOKIE = "auth_token";
    private static final String REFRESH_COOKIE = "refresh_token";

    private final AuthService authService;
    private final JwtUtil jwtUtil;
    private final boolean cookieSecure;
    private final long accessTtlMs;
    private final long refreshTtlMs;

    public AuthController(AuthService authService,
                         JwtUtil jwtUtil,
                         @Value("${app.cookie.secure:false}") boolean cookieSecure,
                         @Value("${app.jwt.access-ttl-ms}") long accessTtlMs,
                         @Value("${app.jwt.refresh-ttl-ms}") long refreshTtlMs) {
        this.authService = authService;
        this.jwtUtil = jwtUtil;
        this.cookieSecure = cookieSecure;
        this.accessTtlMs = accessTtlMs;
        this.refreshTtlMs = refreshTtlMs;
    }

    @PostMapping("/register")
    public ResponseEntity<UserResponse> register(@Valid @RequestBody RegisterRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(req));
    }

    @PostMapping("/login")
    public ResponseEntity<UserResponse> login(@Valid @RequestBody LoginRequest req) {
        return withAuthCookies(authService.login(req));
    }

    @PostMapping("/refresh")
    public ResponseEntity<UserResponse> refresh(@CookieValue(name = REFRESH_COOKIE, required = false) String refreshToken) {
        return withAuthCookies(authService.refresh(refreshToken));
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
        if (accessToken == null || accessToken.isBlank()) {
            throw new BusinessException(401, "UNAUTHENTICATED", "Chưa đăng nhập");
        }
        final Claims claims;
        try {
            claims = jwtUtil.verify(accessToken);
        } catch (Exception e) {
            throw new BusinessException(401, "INVALID_TOKEN", "Phiên đăng nhập không hợp lệ");
        }
        Long id = ((Number) claims.get("id")).longValue();
        return ResponseEntity.ok(new UserResponse(
                id,
                (String) claims.get("email"),
                (String) claims.get("name"),
                (String) claims.get("role")
        ));
    }

    private ResponseEntity<UserResponse> withAuthCookies(AuthTokens tokens) {
        return ResponseEntity.ok()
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
