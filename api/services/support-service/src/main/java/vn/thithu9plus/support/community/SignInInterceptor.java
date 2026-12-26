package vn.thithu9plus.support.community;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import vn.thithu9plus.support.auth.AuthSupport;

import java.util.Arrays;

/** Every community, friend and message address, reading included, needs a signed-in member: none can be forgotten. */
@Configuration
public class SignInInterceptor implements WebMvcConfigurer, HandlerInterceptor {

    static final String USER = "communityUserId";

    private final AuthSupport auth;

    public SignInInterceptor(AuthSupport auth) {
        this.auth = auth;
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(this).addPathPatterns("/api/support/community/**", "/api/support/social/**");
    }

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        Cookie[] cookies = request.getCookies();
        String token = cookies == null ? null : Arrays.stream(cookies)
                .filter(c -> "auth_token".equals(c.getName())).map(Cookie::getValue).findFirst().orElse(null);
        request.setAttribute(USER, auth.requireUserId(token));
        return true;
    }
}
