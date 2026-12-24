package vn.thithu9plus.school.auth;

import io.jsonwebtoken.Claims;
import org.springframework.stereotype.Component;
import vn.thithu9plus.common.exception.BusinessException;
import vn.thithu9plus.common.security.JwtUtil;

@Component
public class AuthSupport {

    private final JwtUtil jwtUtil;

    public AuthSupport(JwtUtil jwtUtil) {
        this.jwtUtil = jwtUtil;
    }

    public long requireAdmin(String token) {
        if (token == null || token.isBlank()) {
            throw new BusinessException(401, "UNAUTHENTICATED", "Chưa đăng nhập");
        }
        final Claims c;
        try {
            c = jwtUtil.verify(token);
        } catch (Exception e) {
            throw new BusinessException(401, "INVALID_TOKEN", "Phiên đăng nhập không hợp lệ");
        }
        if (!"ADMIN".equals(c.get("role"))) {
            throw new BusinessException(403, "FORBIDDEN", "Chỉ quản trị viên");
        }
        return ((Number) c.get("id")).longValue();
    }
}
