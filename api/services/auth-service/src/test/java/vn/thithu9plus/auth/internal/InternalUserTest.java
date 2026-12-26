package vn.thithu9plus.auth.internal;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.core.env.Environment;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import vn.thithu9plus.auth.profile.UserAvatar;
import vn.thithu9plus.auth.profile.UserAvatarRepository;
import vn.thithu9plus.auth.user.Role;
import vn.thithu9plus.auth.user.User;
import vn.thithu9plus.auth.user.UserRepository;
import vn.thithu9plus.auth.user.UserStatus;

import java.net.URI;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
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
    @Autowired
    JdbcClient jdbc;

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

    @Test
    void whatFriendsSeeAndWhoCanBeFound() throws Exception {
        User an = account("an.tim@test.local", "Trần Tìm Thấy");
        User away = account("vang@test.local", "Trần Tìm Vắng");
        away.changeStatus(UserStatus.LOCKED, null, "thử", null, Instant.now());
        users.save(away);
        User address = account("tim.kiem@test.local", "tim.kiem@test.local");

        jdbc.sql("DELETE FROM user_profiles WHERE user_id = ?").param(an.getId()).update();
        jdbc.sql("""
                        INSERT INTO user_profiles (user_id, phone, bio, visibility, facebook, birth_day, birth_year)
                        VALUES (?, '0900000000', 'Ôn thi khối A', 'FRIENDS', 'an.tim', '05/09', 2008)""")
                .param(an.getId()).update();
        String about = "/internal/users/" + an.getId() + "/about";
        // the bio is for everyone, the link and the birth date are for the friends chosen
        String stranger = get(about, "for-tests").body();
        assertTrue(stranger.contains("Ôn thi khối A"), stranger);
        assertTrue(stranger.contains("\"birthDate\":null") && stranger.contains("\"facebook\":null"), stranger);
        String shared = get(about + "?friend=true", "for-tests").body();
        assertTrue(shared.contains("05/09/2008") && shared.contains("an.tim\""), shared);
        assertFalse(shared.contains("0900"), shared);
        jdbc.sql("UPDATE user_profiles SET visibility = 'PRIVATE' WHERE user_id = ?").param(an.getId()).update();
        String closed = get(about + "?friend=true", "for-tests").body();
        assertTrue(closed.contains("Ôn thi khối A"), closed);
        assertTrue(closed.contains("\"birthDate\":null") && closed.contains("\"facebook\":null"), closed);

        assertEquals(401, get("/internal/users/search?q=Tim", null).statusCode());
        String found = get("/internal/users/search?q=" + URLEncoder.encode("tìm", StandardCharsets.UTF_8), "for-tests").body();
        assertTrue(found.contains("Trần Tìm Thấy"), found);
        assertFalse(found.contains("Vắng") || found.contains("@"), found);
        // an address used as a name cannot be probed, and neither can the wildcard find everyone
        assertEquals("[]", get("/internal/users/search?q=kiem", "for-tests").body());
        assertEquals("[]", get("/internal/users/search?q=%25%25", "for-tests").body());
        assertEquals("[]", get("/internal/users/search?q=T", "for-tests").body());
        assertTrue(address.getId() > 0);
    }
}
