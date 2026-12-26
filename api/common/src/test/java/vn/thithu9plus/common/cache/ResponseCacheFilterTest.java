package vn.thithu9plus.common.cache;

import jakarta.servlet.FilterChain;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.redis.RedisConnectionFailureException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import java.time.Duration;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class ResponseCacheFilterTest {

    private final Map<String, String> store = new HashMap<>();
    private final AtomicInteger reads = new AtomicInteger();
    private StringRedisTemplate redis;
    private ValueOperations<String, String> values;
    private ResponseCacheFilter filter;

    @BeforeEach
    @SuppressWarnings("unchecked")
    void setUp() {
        redis = mock(StringRedisTemplate.class);
        values = mock(ValueOperations.class);
        when(redis.opsForValue()).thenReturn(values);
        when(values.get(any())).thenAnswer(i -> store.get(i.<String>getArgument(0)));
        doAnswer(i -> store.put(i.getArgument(0), i.getArgument(1)))
                .when(values).set(anyString(), anyString(), any(Duration.class));
        when(values.increment(anyString())).thenAnswer(i -> {
            long next = Long.parseLong(store.getOrDefault(i.<String>getArgument(0), "0")) + 1;
            store.put(i.getArgument(0), Long.toString(next));
            return next;
        });
        filter = new ResponseCacheFilter(redis, "test", List.of("/api/things", "/api/things/*"),
                List.of("/api/things/*/view"), Duration.ofSeconds(60));
    }

    private MockHttpServletResponse call(String method, String uri, String query, int status) throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest(method, uri);
        request.setQueryString(query);
        MockHttpServletResponse response = new MockHttpServletResponse();
        FilterChain chain = (req, res) -> {
            var http = (jakarta.servlet.http.HttpServletResponse) res;
            http.setStatus(status);
            http.setContentType("application/json");
            http.setHeader("X-Total-Count", "7");
            res.getOutputStream().write(("{\"n\":\"Đề " + reads.incrementAndGet() + "\"}").getBytes("UTF-8"));
        };
        filter.doFilter(request, response, chain);
        return response;
    }

    @Test
    void secondReadComesFromTheCacheWithTheSameBodyAndTotal() throws Exception {
        MockHttpServletResponse first = call("GET", "/api/things", "page=1", 200);
        MockHttpServletResponse second = call("GET", "/api/things", "page=1", 200);

        assertEquals("MISS", first.getHeader("X-Cache"));
        assertEquals("HIT", second.getHeader("X-Cache"));
        assertEquals(first.getContentAsString(java.nio.charset.StandardCharsets.UTF_8),
                second.getContentAsString(java.nio.charset.StandardCharsets.UTF_8));
        assertEquals("7", second.getHeader("X-Total-Count"));
        assertEquals(1, reads.get());
    }

    @Test
    void anotherQueryIsAnotherEntry() throws Exception {
        call("GET", "/api/things", "page=1", 200);
        call("GET", "/api/things", "page=2", 200);
        assertEquals(2, reads.get());
    }

    @Test
    void aWriteDropsTheEntriesButAViewCounterDoesNot() throws Exception {
        call("GET", "/api/things/1", null, 200);
        call("POST", "/api/things/1/view", null, 204);
        assertEquals("HIT", call("GET", "/api/things/1", null, 200).getHeader("X-Cache"));

        call("DELETE", "/api/things/1", null, 204);
        assertEquals("MISS", call("GET", "/api/things/1", null, 200).getHeader("X-Cache"));
    }

    @Test
    void errorsAndOtherPathsAreNotCached() throws Exception {
        call("GET", "/api/things/1", null, 404);
        call("GET", "/api/things/1", null, 404);
        call("GET", "/api/things/1/download", null, 200);
        call("GET", "/api/things/1/download", null, 200);
        assertEquals(4, reads.get());
    }

    @Test
    void withoutRedisTheRequestStillSucceeds() throws Exception {
        when(values.get(any())).thenThrow(new RedisConnectionFailureException("down"));
        MockHttpServletResponse response = call("GET", "/api/things", null, 200);
        assertEquals(200, response.getStatus());
        assertEquals(1, reads.get());
    }
}
