package vn.thithu9plus.auth.reset;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import vn.thithu9plus.auth.token.TokenCodec;
import vn.thithu9plus.auth.user.Role;
import vn.thithu9plus.auth.user.UserRepository;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Instant;
import java.util.UUID;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** The real service over HTTP, with the real migrations on an in-memory database. Only the mailer is a mock. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
        "spring.datasource.url=jdbc:h2:mem:auth;MODE=MySQL;DATABASE_TO_LOWER=TRUE;CASE_INSENSITIVE_IDENTIFIERS=TRUE",
        "spring.datasource.username=sa",
        "spring.datasource.password="
})
class AccountFlowTest {

    private static final String OLD = "mat-khau-cu";
    private static final String NEW = "mat-khau-moi";

    @Value("${local.server.port}")
    private int port;
    @Autowired
    private UserRepository users;
    @Autowired
    private PasswordResetTokenRepository resets;
    @Autowired
    private PasswordResetService service;
    @MockitoBean
    private ResetMailer mailer;

    private final HttpClient http = HttpClient.newHttpClient();
    private String email;

    @BeforeEach
    void setUp() {
        email = UUID.randomUUID() + "@test.local";
        when(mailer.isConfigured()).thenReturn(true);
    }

    @Test
    void registeringSignsIn() throws Exception {
        HttpResponse<String> res = register();
        assertEquals(201, res.statusCode());
        assertEquals(200, send("GET", "/me", null, cookies(res)).statusCode());
        assertEquals(409, register().statusCode());
    }

    @Test
    void emailedLinkChangesThePasswordOnceAndSignsOutEverywhere() throws Exception {
        String oldSession = cookies(register());
        assertEquals(200, post("/forgot-password", emailBody(email), "").statusCode());
        String token = emailedToken();

        assertEquals(200, reset(token, NEW).statusCode());
        assertEquals(401, login(OLD).statusCode());
        assertEquals(200, login(NEW).statusCode());
        assertEquals(401, post("/refresh", "", oldSession).statusCode());

        HttpResponse<String> again = reset(token, "mat-khau-khac");
        assertEquals(400, again.statusCode());
        assertTrue(again.body().contains("INVALID_RESET_TOKEN"));
        assertEquals(200, login(NEW).statusCode());
    }

    @Test
    void unknownAddressGetsTheSameAnswerAndNoEmail() throws Exception {
        register();
        String known = post("/forgot-password", emailBody(email), "").body();
        HttpResponse<String> unknown = post("/forgot-password", emailBody("khong-co-" + email), "");
        assertEquals(200, unknown.statusCode());
        assertEquals(known, unknown.body());
        verify(mailer, never()).send(eq("khong-co-" + email), any(), any(), anyLong());
    }

    @Test
    void secondRequestRightAfterDoesNotSendAgain() throws Exception {
        register();
        post("/forgot-password", emailBody(email), "");
        post("/forgot-password", emailBody(email), "");
        verify(mailer, times(1)).send(eq(email), any(), any(), anyLong());
    }

    @Test
    void saysSoWhenEmailIsNotSetUp() throws Exception {
        when(mailer.isConfigured()).thenReturn(false);
        HttpResponse<String> res = post("/forgot-password", emailBody(email), "");
        assertEquals(503, res.statusCode());
        assertTrue(res.body().contains("quản trị viên"));
    }

    @Test
    void expiredMalformedAndWeakResetsAreRejected() throws Exception {
        register();
        Long id = users.findByEmail(email).orElseThrow().getId();
        resets.save(new PasswordResetToken(id, TokenCodec.sha256("het-han-" + email), Instant.now().minusSeconds(5)));
        assertEquals(400, reset("het-han-" + email, NEW).statusCode());
        assertEquals(400, reset("khong-ton-tai", NEW).statusCode());

        String token = service.createLink(email).replaceAll(".*token=", "");
        assertEquals(400, reset(token, "12345").statusCode());
        assertEquals(400, reset(token, "ậ".repeat(40)).statusCode());
        assertEquals(200, login(OLD).statusCode());
        assertEquals(200, reset(token, NEW).statusCode());
    }

    @Test
    void onlyAdministratorsCreateLinksAndNotForAdministrators() throws Exception {
        String student = cookies(register());
        String admin = "admin-" + email;
        assertTrue(service.createOrResetAdmin(admin, "Quản trị", OLD));
        String adminCookies = cookies(post("/login", loginBody(admin, OLD), ""));

        assertEquals(401, post("/admin/reset-link", emailBody(email), "").statusCode());
        assertEquals(403, post("/admin/reset-link", emailBody(email), student).statusCode());
        assertEquals(403, post("/admin/reset-link", emailBody(admin), adminCookies).statusCode());
        assertEquals(404, post("/admin/reset-link", emailBody("x" + email), adminCookies).statusCode());

        HttpResponse<String> res = post("/admin/reset-link", emailBody(email), adminCookies);
        assertEquals(200, res.statusCode());
        String token = res.body().replaceAll(".*token=([\\w-]+).*", "$1");
        assertEquals(200, reset(token, NEW).statusCode());
        assertEquals(200, login(NEW).statusCode());
    }

    @Test
    void turningAnAccountIntoAdministratorReplacesItsPasswordAndSessions() throws Exception {
        String before = cookies(register());
        assertFalse(service.createOrResetAdmin(email, "bỏ qua", NEW));
        assertEquals(Role.ADMIN, users.findByEmail(email).orElseThrow().getRole());
        assertEquals(401, login(OLD).statusCode());
        assertTrue(login(NEW).body().contains("ADMIN"));
        assertEquals(401, post("/refresh", "", before).statusCode());
    }

    @Test
    void renamingShowsAtOnceAndReplacesTheSession() throws Exception {
        String before = cookies(register());
        assertEquals(401, send("PUT", "/me", "{\"name\":\"Huyền\"}", "").statusCode());
        assertEquals(400, send("PUT", "/me", "{\"name\":\"  \"}", before).statusCode());

        HttpResponse<String> res = send("PUT", "/me", "{\"name\":\" Nguyễn Huyền \"}", before);
        assertEquals(200, res.statusCode());
        assertTrue(send("GET", "/me", null, cookies(res)).body().contains("\"Nguyễn Huyền\""));
        assertEquals(401, post("/refresh", "", before).statusCode());
        assertEquals(200, post("/refresh", "", cookies(res)).statusCode());
    }

    @Test
    void changingThePasswordNeedsTheCurrentOneAndKeepsOnlyThisSession() throws Exception {
        String here = cookies(register());
        String elsewhere = cookies(login(OLD));
        assertEquals(401, post("/change-password", changeBody(OLD, NEW), "").statusCode());
        assertEquals(400, post("/change-password", changeBody("sai-mat-khau", NEW), here).statusCode());
        assertEquals(400, post("/change-password", changeBody(OLD, "12345"), here).statusCode());
        assertEquals(200, login(OLD).statusCode());

        HttpResponse<String> res = post("/change-password", changeBody(OLD, NEW), here);
        assertEquals(200, res.statusCode());
        assertEquals(200, post("/refresh", "", cookies(res)).statusCode());
        assertEquals(401, post("/refresh", "", elsewhere).statusCode());
        assertEquals(401, login(OLD).statusCode());
        assertEquals(200, login(NEW).statusCode());
    }

    @Test
    void administratorsNeedALongerPassword() throws Exception {
        service.createOrResetAdmin(email, "Quản trị", OLD);
        String admin = cookies(login(OLD));
        assertEquals(400, post("/change-password", changeBody(OLD, "ngan-qua"), admin).statusCode());
        assertEquals(200, post("/change-password", changeBody(OLD, NEW), admin).statusCode());
    }

    private static String changeBody(String current, String next) {
        return "{\"currentPassword\":\"%s\",\"newPassword\":\"%s\"}".formatted(current, next);
    }

    private String emailedToken() {
        ArgumentCaptor<String> link = ArgumentCaptor.forClass(String.class);
        verify(mailer).send(eq(email), any(), link.capture(), anyLong());
        assertTrue(link.getValue().startsWith("/#/dat-lai-mat-khau?token="));
        return link.getValue().substring(link.getValue().indexOf('=') + 1);
    }

    private HttpResponse<String> register() throws Exception {
        return post("/register", "{\"email\":\"%s\",\"password\":\"%s\",\"name\":\"An\"}".formatted(email, OLD), "");
    }

    private HttpResponse<String> login(String password) throws Exception {
        return post("/login", loginBody(email, password), "");
    }

    private HttpResponse<String> reset(String token, String password) throws Exception {
        return post("/reset-password", "{\"token\":\"%s\",\"password\":\"%s\"}".formatted(token, password), "");
    }

    private static String emailBody(String address) {
        return "{\"email\":\"%s\"}".formatted(address);
    }

    private static String loginBody(String address, String password) {
        return "{\"email\":\"%s\",\"password\":\"%s\"}".formatted(address, password);
    }

    private static String cookies(HttpResponse<String> res) {
        return res.headers().allValues("set-cookie").stream().map(c -> c.split(";")[0]).collect(Collectors.joining("; "));
    }

    private HttpResponse<String> post(String path, String body, String cookies) throws Exception {
        return send("POST", path, body, cookies);
    }

    private HttpResponse<String> send(String method, String path, String body, String cookies) throws Exception {
        HttpRequest.Builder req = HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/api/auth" + path))
                .header("Content-Type", "application/json")
                .method(method, body == null ? HttpRequest.BodyPublishers.noBody() : HttpRequest.BodyPublishers.ofString(body));
        if (!cookies.isEmpty()) {
            req.header("Cookie", cookies);
        }
        return http.send(req.build(), HttpResponse.BodyHandlers.ofString());
    }
}
