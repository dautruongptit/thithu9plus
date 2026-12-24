package vn.thithu9plus.support.auth;

import io.jsonwebtoken.Claims;
import org.springframework.stereotype.Component;
import vn.thithu9plus.common.exception.BusinessException;
import vn.thithu9plus.common.security.JwtUtil;

/**
 * Reads the authenticated user from the {@code auth_token} JWT cookie.
 */
@Component
public class AuthSupport {

    private final JwtUtil jwtUtil;

    public AuthSupport(JwtUtil jwtUtil) {
        this.jwtUtil = jwtUtil;
    }

    private Claims claims(String token) {
        if (token == null || token.isBlank()) {
            throw new BusinessException(401, "UNAUTHENTICATED", "Chưa đăng nhập");
        }
        try {
            return jwtUtil.verify(token);
        } catch (Exception e) {
            throw new BusinessException(401, "INVALID_TOKEN", "Phiên đăng nhập không hợp lệ");
        }
    }

    public long requireUserId(String token) {
        return ((Number) claims(token).get("id")).longValue();
    }

    public long requireAdmin(String token) {
        Claims c = claims(token);
        if (!"ADMIN".equals(c.get("role"))) {
            throw new BusinessException(403, "FORBIDDEN", "Chỉ quản trị viên");
        }
        return ((Number) c.get("id")).longValue();
    }
}
