package vn.thithu9plus.auth.auth;

import io.jsonwebtoken.Claims;
import org.springframework.stereotype.Component;
import vn.thithu9plus.auth.user.UserRepository;
import vn.thithu9plus.auth.user.UserStatus;
import vn.thithu9plus.common.exception.BusinessException;
import vn.thithu9plus.common.security.JwtUtil;

import java.time.Instant;

/**
 * Reads the signed-in user from the access cookie, or answers 401. A suspended or locked account is refused
 * at once, although its access token has not expired yet. Why it is blocked is told only at sign-in.
 */
@Component
public class AccessTokens {

    public static final String COOKIE = "auth_token";

    private final JwtUtil jwtUtil;
    private final UserRepository users;

    public AccessTokens(JwtUtil jwtUtil, UserRepository users) {
        this.jwtUtil = jwtUtil;
        this.users = users;
    }

    public Claims require(String accessToken) {
        if (accessToken == null || accessToken.isBlank()) {
            throw new BusinessException(401, "UNAUTHENTICATED", "Chưa đăng nhập");
        }
        Claims claims;
        try {
            claims = jwtUtil.verify(accessToken);
        } catch (Exception e) {
            throw new BusinessException(401, "INVALID_TOKEN", "Phiên đăng nhập không hợp lệ");
        }
        if (users.findById(userId(claims)).filter(u -> u.effectiveStatus(Instant.now()) != UserStatus.ACTIVE).isPresent()) {
            throw blocked();
        }
        return claims;
    }

    static BusinessException blocked() {
        return new BusinessException(401, "ACCOUNT_BLOCKED", "Phiên đăng nhập đã kết thúc. Hãy đăng nhập lại để xem chi tiết.");
    }

    public long requireUserId(String accessToken) {
        return userId(require(accessToken));
    }

    /** The signed-in administrator's id, or 403 for anybody else. */
    public long requireAdminId(String accessToken) {
        Claims claims = require(accessToken);
        if (!"ADMIN".equals(claims.get("role"))) {
            throw new BusinessException(403, "FORBIDDEN", "Chỉ quản trị viên");
        }
        return userId(claims);
    }

    static long userId(Claims claims) {
        return ((Number) claims.get("id")).longValue();
    }
}
