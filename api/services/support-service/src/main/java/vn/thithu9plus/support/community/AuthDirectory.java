package vn.thithu9plus.support.community;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import vn.thithu9plus.common.exception.BusinessException;

import java.time.Duration;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

/** Calls auth-service's /internal/users with the shared token. */
@Component
public class AuthDirectory implements MemberDirectory {

    private static final Logger log = LoggerFactory.getLogger(AuthDirectory.class);
    private static final long KEEP_MS = 60_000;
    private static final ParameterizedTypeReference<List<Member>> MEMBERS = new ParameterizedTypeReference<>() {
    };

    private record Kept(Member member, long until) {
    }

    private record Picture(String image) {
    }

    private final Map<Long, Kept> cache = new ConcurrentHashMap<>();
    private final RestClient client;

    public AuthDirectory(@Value("${app.services.auth-url:http://localhost:8701}") String url,
                         @Value("${app.internal-token:}") String token) {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(2));
        factory.setReadTimeout(Duration.ofSeconds(4));
        this.client = RestClient.builder().baseUrl(url).requestFactory(factory)
                .defaultHeader("x-internal-token", token).build();
    }

    @Override
    public Map<Long, Member> members(Collection<Long> ids) {
        Map<Long, Member> found = new HashMap<>();
        long now = System.currentTimeMillis();
        List<Long> missing = ids.stream().distinct().filter(id -> {
            Kept kept = cache.get(id);
            if (kept != null && kept.until() > now) {
                found.put(id, kept.member());
                return false;
            }
            return true;
        }).toList();
        if (!missing.isEmpty()) {
            try {
                fetch(missing).forEach(m -> found.put(m.id(), m));
            } catch (RuntimeException e) {
                // a page of posts is still worth showing without names
                log.warn("auth-service did not answer: {}", e.getMessage());
            }
        }
        return found;
    }

    private List<Member> fetch(List<Long> ids) {
        String joined = ids.stream().map(String::valueOf).collect(Collectors.joining(","));
        List<Member> members = client.get().uri("/internal/users?ids={ids}", joined).retrieve().body(MEMBERS);
        if (members == null) {
            return List.of();
        }
        long until = System.currentTimeMillis() + KEEP_MS;
        members.forEach(m -> cache.put(m.id(), new Kept(m, until)));
        return members;
    }

    @Override
    public Optional<Member> fresh(long id) {
        try {
            return fetch(List.of(id)).stream().findFirst();
        } catch (RuntimeException e) {
            log.warn("auth-service did not answer: {}", e.getMessage());
            throw new BusinessException(503, "ACCOUNT_CHECK_FAILED", "Chưa kiểm tra được tài khoản, vui lòng thử lại sau");
        }
    }

    @Override
    public Optional<String> avatar(long id) {
        try {
            Picture picture = client.get().uri("/internal/users/{id}/avatar", id).retrieve().body(Picture.class);
            return Optional.ofNullable(picture).map(Picture::image);
        } catch (RuntimeException e) {
            log.warn("No picture for member {}: {}", id, e.getMessage());
            return Optional.empty();
        }
    }

    @Override
    public List<Member> search(String words, int limit) {
        try {
            List<Member> found = client.get().uri("/internal/users/search?q={q}&limit={limit}", words, limit)
                    .retrieve().body(MEMBERS);
            return found != null ? found : List.of();
        } catch (RuntimeException e) {
            log.warn("auth-service did not answer: {}", e.getMessage());
            throw new BusinessException(503, "ACCOUNT_CHECK_FAILED", "Chưa tìm được, vui lòng thử lại sau");
        }
    }

    @Override
    public About about(long id, boolean friend) {
        try {
            About about = client.get().uri("/internal/users/{id}/about?friend={friend}", id, friend).retrieve().body(About.class);
            return about != null ? about : new About(null, null, null, null, null, null);
        } catch (RuntimeException e) {
            log.warn("No profile text for member {}: {}", id, e.getMessage());
            return new About(null, null, null, null, null, null);
        }
    }
}
