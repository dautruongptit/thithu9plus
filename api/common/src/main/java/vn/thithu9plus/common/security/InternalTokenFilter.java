package vn.thithu9plus.common.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

/**
 * Guards internal service-to-service endpoints. Any request whose path starts
 * with {@code /internal/} must carry a matching {@code x-internal-token} header.
 * Fail-closed: if no token is configured, internal paths are rejected.
 */
@Component
public class InternalTokenFilter extends OncePerRequestFilter {

    private final String internalToken;

    public InternalTokenFilter(@Value("${app.internal-token:}") String internalToken) {
        this.internalToken = internalToken;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        if (request.getRequestURI().startsWith("/internal/")) {
            String provided = request.getHeader("x-internal-token");
            if (internalToken == null || internalToken.isBlank() || !internalToken.equals(provided)) {
                response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                response.setContentType("application/json;charset=UTF-8");
                response.getWriter().write("{\"code\":\"INVALID_INTERNAL_TOKEN\",\"message\":\"Thiếu hoặc sai x-internal-token\"}");
                return;
            }
        }
        filterChain.doFilter(request, response);
    }
}
