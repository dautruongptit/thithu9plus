package vn.thithu9plus.exam.auth;

import io.jsonwebtoken.Claims;
import org.springframework.stereotype.Component;
import vn.thithu9plus.common.exception.BusinessException;
import vn.thithu9plus.common.security.JwtUtil;

/**
 * Extracts the authenticated user id from the {@code auth_token} JWT cookie.
 * Exam endpoints require a logged-in user.
 */
@Component
public class AuthSupport {

    private final JwtUtil jwtUtil;

    public AuthSupport(JwtUtil jwtUtil) {
        this.jwtUtil = jwtUtil;
    }

    public long requireUserId(String accessToken) {
        if (accessToken == null || accessToken.isBlank()) {
            throw new BusinessException(401, "UNAUTHENTICATED", "Chưa đăng nhập");
        }
        try {
            Claims claims = jwtUtil.verify(accessToken);
            return ((Number) claims.get("id")).longValue();
        } catch (BusinessException e) {
            throw e;
        } catch (Exception e) {
            throw new BusinessException(401, "INVALID_TOKEN", "Phiên đăng nhập không hợp lệ");
        }
    }
}
