package vn.thithu9plus.auth.internal;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.core.env.Environment;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import vn.thithu9plus.auth.profile.UserAvatar;
import vn.thithu9plus.auth.profile.UserAvatarRepository;
import vn.thithu9plus.auth.user.Role;
import vn.thithu9plus.auth.user.User;
import vn.thithu9plus.auth.user.UserRepository;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** The endpoints other services call, over HTTP so the token filter is part of the test. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class InternalUserTest {

    @DynamicPropertySource
    static void properties(DynamicPropertyRegistry properties) {
        String mysql = System.getenv("TEST_MYSQL");
        properties.add("spring.datasource.url", () -> mysql == null
                ? "jdbc:h2:mem:internal;MODE=MySQL;DATABASE_TO_LOWER=TRUE;CASE_INSENSITIVE_IDENTIFIERS=TRUE"
                : "jdbc:mysql://" + mysql + "/internal_test?createDatabaseIfNotExist=true&allowPublicKeyRetrieval=true&useSSL=false");
        properties.add("spring.datasource.username", () -> mysql == null ? "sa" : "root");
        properties.add("spring.datasource.password", () -> mysql == null ? "" : System.getenv("TEST_MYSQL_PASSWORD"));
        properties.add("app.internal-token", () -> "for-tests");
    }

    @Autowired
    Environment environment;
    @Autowired
    UserRepository users;
    @Autowired
    UserAvatarRepository avatars;

    private HttpResponse<String> get(String path, String token) throws Exception {
        HttpRequest.Builder request = HttpRequest.newBuilder(
                URI.create("http://localhost:" + environment.getProperty("local.server.port") + path));
        if (token != null) {
            request.header("x-internal-token", token);
        }
        return HttpClient.newHttpClient().send(request.build(), HttpResponse.BodyHandlers.ofString());
    }

    private User account(String email, String name) {
        User user = users.findByEmail(email).orElseGet(User::new);
        user.setEmail(email);
        user.setName(name);
        user.setPasswordHash("x");
        user.setRole(Role.USER);
        return users.save(user);
    }

    @Test
    void membersAreSharedOnlyWithTheTokenAndWithoutContactDetails() throws Exception {
        User an = account("an.internal@test.local", "Nguyễn An");
        User unnamed = account("khong.ten@test.local", "khong.ten@test.local");
        avatars.save(new UserAvatar(an.getId(), "data:image/png;base64,iVBORw0KGgo="));
        String path = "/internal/users?ids=" + an.getId() + "," + unnamed.getId() + ",999999";

        assertEquals(401, get(path, null).statusCode());
        assertEquals(401, get(path, "wrong").statusCode());
        assertEquals(401, get("/internal/users/" + an.getId() + "/avatar", null).statusCode());

        String body = get(path, "for-tests").body();
        assertTrue(body.contains("Nguyễn An") && body.contains("\"hasAvatar\":true") && body.contains("ACTIVE"), body);
        assertTrue(body.contains("Thành viên"), body);
        assertFalse(body.contains("@"), body);
        assertTrue(get("/internal/users/" + an.getId() + "/avatar", "for-tests").body().contains("data:image/png"));
        // nothing was set to be shown to everyone
        assertTrue(get("/internal/users/" + an.getId() + "/about", "for-tests").body().contains("\"bio\":null"));
    }
}
