package vn.thithu9plus.auth.saved;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import vn.thithu9plus.auth.user.User;
import vn.thithu9plus.auth.user.UserRepository;
import vn.thithu9plus.common.exception.BusinessException;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.Collections;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

/** Bookmarks with the real migrations on an in-memory database. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
        "spring.datasource.url=jdbc:h2:mem:saved;MODE=MySQL;DATABASE_TO_LOWER=TRUE;CASE_INSENSITIVE_IDENTIFIERS=TRUE",
        "spring.datasource.username=sa",
        "spring.datasource.password="
})
class SavedItemServiceTest {

    @Autowired
    private SavedItemService service;
    @Autowired
    private UserRepository users;
    @Value("${local.server.port}")
    private int port;

    private long an;
    private long binh;

    @BeforeEach
    void setUp() {
        an = newUser();
        binh = newUser();
    }

    private long newUser() {
        User u = new User();
        u.setEmail(UUID.randomUUID() + "@test.local");
        u.setPasswordHash("x");
        u.setName("An");
        return users.save(u).getId();
    }

    private static void assertStatus(int status, Runnable call) {
        assertEquals(status, assertThrows(BusinessException.class, call::run).getStatus());
    }

    @Test
    void keepsEachStudentsItems_newestFirst_andRemovesOnlyTheirs() {
        service.save(an, "documents", "3");
        service.save(an, "documents", "12");
        service.save(an, "schools", "bka");
        service.save(binh, "documents", "3");
        assertEquals(new SavedItemsResponse(List.of(12L, 3L), List.of("BKA")), service.list(an));

        service.remove(an, "documents", "3");
        service.remove(an, "documents", "3");
        assertEquals(List.of(12L), service.list(an).documents());
        assertEquals(List.of(3L), service.list(binh).documents());
    }

    @Test
    void savingTwice_evenAtTheSameTime_keepsOneItem() throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(8);
        try {
            Callable<Void> save = () -> { service.save(an, "schools", "QHI"); return null; };
            for (Future<Void> f : pool.invokeAll(Collections.nCopies(16, save))) {
                f.get();
            }
        } finally {
            pool.shutdown();
        }
        assertEquals(List.of("QHI"), service.list(an).schools());
    }

    @Test
    void rejectsUnknownKindsAndMalformedKeys() {
        assertStatus(404, () -> service.save(an, "teachers", "1"));
        for (String bad : List.of("0", "-1", "abc", "1e3", "9999999999999999999")) {
            assertStatus(400, () -> service.save(an, "documents", bad));
        }
        assertStatus(400, () -> service.save(an, "schools", "<b>"));
    }

    @Test
    void stopsAtTheLimit() {
        for (int i = 1; i <= SavedItemService.LIMIT; i++) {
            service.save(an, "documents", String.valueOf(i));
        }
        assertStatus(400, () -> service.save(an, "documents", "9999"));
        service.save(an, "documents", "1"); // already there, so still fine
    }

    @Test
    void needsASignedInStudent() throws Exception {
        HttpClient http = HttpClient.newHttpClient();
        for (String[] call : List.of(new String[]{"GET", ""}, new String[]{"PUT", "/documents/1"}, new String[]{"DELETE", "/documents/1"})) {
            HttpRequest req = HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/api/auth/saved" + call[1]))
                    .method(call[0], HttpRequest.BodyPublishers.noBody()).build();
            assertEquals(401, http.send(req, HttpResponse.BodyHandlers.ofString()).statusCode(), call[0]);
        }
    }
}
