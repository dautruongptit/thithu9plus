package vn.thithu9plus.common.cache;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnClass;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;
import org.springframework.util.AntPathMatcher;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.util.ContentCachingResponseWrapper;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;

/**
 * Keeps the JSON answers of public read endpoints in Redis for a short while.
 *
 * <p>Only the paths in {@code app.cache.paths} are cached, so they must answer the same to everyone.
 * Any successful write to the service makes the older entries unreachable, except writes on the
 * {@code app.cache.keep-on} paths (view counters and the like). Without Redis every request simply
 * goes to the database as before.
 */
@Component
@ConditionalOnClass(name = "org.springframework.data.redis.core.StringRedisTemplate")
@ConditionalOnProperty(name = "app.cache.enabled", havingValue = "true")
public class ResponseCacheFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(ResponseCacheFilter.class);
    private static final String TOTAL = "X-Total-Count";
    private static final String MARK = "X-Cache";
    private static final int MAX_BODY = 512 * 1024;
    private static final long PAUSE_MS = 30_000;

    private final StringRedisTemplate redis;
    private final String prefix;
    private final List<String> paths;
    private final List<String> keepOn;
    private final Duration ttl;
    private final AntPathMatcher matcher = new AntPathMatcher();
    /** After Redis fails, requests skip it until this moment instead of each waiting for a timeout. */
    private volatile long skipUntil;

    public ResponseCacheFilter(StringRedisTemplate redis,
                               @Value("${spring.application.name}") String service,
                               @Value("${app.cache.paths:}") List<String> paths,
                               @Value("${app.cache.keep-on:}") List<String> keepOn,
                               @Value("${app.cache.ttl:60s}") Duration ttl) {
        this.redis = redis;
        this.prefix = "st9:" + service + ":";
        this.paths = paths;
        this.keepOn = keepOn;
        this.ttl = ttl;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain chain) throws ServletException, IOException {
        String method = request.getMethod();
        String path = request.getRequestURI();
        if ("GET".equals(method)) {
            if (matches(paths, path) && System.currentTimeMillis() >= skipUntil) {
                serve(request, response, chain);
            } else {
                chain.doFilter(request, response);
            }
            return;
        }
        chain.doFilter(request, response);
        boolean writes = !"HEAD".equals(method) && !"OPTIONS".equals(method);
        if (writes && response.getStatus() < 400 && !matches(keepOn, path)) {
            invalidate();
        }
    }

    private void serve(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String key;
        try {
            // The generation is read before the database, so an answer computed during a write
            // is stored under the old one and never served afterwards.
            String generation = redis.opsForValue().get(prefix + "gen");
            String query = request.getQueryString();
            key = prefix + (generation == null ? "0" : generation) + ":" + request.getRequestURI()
                    + (query == null ? "" : "?" + query);
            String hit = redis.opsForValue().get(key);
            if (hit != null) {
                write(response, hit);
                return;
            }
        } catch (RuntimeException e) {
            pause(e);
            chain.doFilter(request, response);
            return;
        }

        ContentCachingResponseWrapper copy = new ContentCachingResponseWrapper(response);
        chain.doFilter(request, copy);
        String type = copy.getContentType();
        int size = copy.getContentSize();
        if (copy.getStatus() == 200 && type != null && type.contains("json") && size > 0 && size <= MAX_BODY) {
            String total = copy.getHeader(TOTAL);
            try {
                redis.opsForValue().set(key, type + "\n" + (total == null ? "" : total) + "\n"
                        + new String(copy.getContentAsByteArray(), StandardCharsets.UTF_8), ttl);
            } catch (RuntimeException e) {
                pause(e);
            }
        }
        response.setHeader(MARK, "MISS");
        copy.copyBodyToResponse();
    }

    private static void write(HttpServletResponse response, String entry) throws IOException {
        String[] parts = entry.split("\n", 3);
        byte[] body = parts[2].getBytes(StandardCharsets.UTF_8);
        response.setStatus(HttpServletResponse.SC_OK);
        response.setContentType(parts[0]);
        if (!parts[1].isEmpty()) {
            response.setHeader(TOTAL, parts[1]);
        }
        response.setHeader(MARK, "HIT");
        response.setContentLength(body.length);
        response.getOutputStream().write(body);
    }

    /** Also on start-up: a new release or a seeder may have changed what the old entries describe. */
    @EventListener(ApplicationReadyEvent.class)
    public void invalidate() {
        try {
            redis.opsForValue().increment(prefix + "gen");
        } catch (RuntimeException e) {
            pause(e);
        }
    }

    private boolean matches(List<String> patterns, String path) {
        return patterns.stream().anyMatch(p -> matcher.match(p, path));
    }

    private void pause(RuntimeException e) {
        skipUntil = System.currentTimeMillis() + PAUSE_MS;
        log.warn("Response cache unavailable, reading from the database: {}", e.getMessage());
    }
}
