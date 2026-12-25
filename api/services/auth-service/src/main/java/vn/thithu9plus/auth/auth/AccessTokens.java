package vn.thithu9plus.auth.auth;

import io.jsonwebtoken.Claims;
import org.springframework.stereotype.Component;
import vn.thithu9plus.common.exception.BusinessException;
import vn.thithu9plus.common.security.JwtUtil;

/** Reads the signed-in user from the access cookie, or answers 401. */
@Component
public class AccessTokens {

    public static final String COOKIE = "auth_token";

    private final JwtUtil jwtUtil;

    public AccessTokens(JwtUtil jwtUtil) {
        this.jwtUtil = jwtUtil;
    }

    public Claims require(String accessToken) {
        if (accessToken == null || accessToken.isBlank()) {
            throw new BusinessException(401, "UNAUTHENTICATED", "Chưa đăng nhập");
        }
        try {
            return jwtUtil.verify(accessToken);
        } catch (Exception e) {
            throw new BusinessException(401, "INVALID_TOKEN", "Phiên đăng nhập không hợp lệ");
        }
    }

    public long requireUserId(String accessToken) {
        return userId(require(accessToken));
    }

    static long userId(Claims claims) {
        return ((Number) claims.get("id")).longValue();
    }
}
