package vn.thithu9plus.auth.reset;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import vn.thithu9plus.auth.token.TokenCodec;
import vn.thithu9plus.auth.user.Role;
import vn.thithu9plus.auth.user.User;
import vn.thithu9plus.auth.user.UserRepository;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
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

    private static final String OLD = "Mat-khau-cu1";
    private static final String NEW = "Mat-khau-moi1";

    @Value("${local.server.port}")
    private int port;
    @Autowired
    private UserRepository users;
    @Autowired
    private PasswordResetTokenRepository resets;
    @Autowired
    private PasswordResetService service;
    @Autowired
    private PasswordEncoder encoder;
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
    void changingTheEmailNeedsThePasswordAndAFreeAddress() throws Exception {
        String here = cookies(register());
        String elsewhere = cookies(login(OLD));
        String link = service.createLink(email).replaceAll(".*token=", "");
        String taken = "taken-" + email;
        service.createOrResetAdmin(taken, "Khác", OLD);
        String next = "new-" + email;

        assertEquals(401, send("PUT", "/me/email", emailChange(next, OLD), "").statusCode());
        assertEquals(400, send("PUT", "/me/email", emailChange(next, "sai-mat-khau"), here).statusCode());
        assertEquals(400, send("PUT", "/me/email", emailChange("khong-phai-email", OLD), here).statusCode());
        assertEquals(409, send("PUT", "/me/email", emailChange(taken, OLD), here).statusCode());

        HttpResponse<String> res = send("PUT", "/me/email", emailChange(next, OLD), here);
        assertEquals(200, res.statusCode());
        assertTrue(send("GET", "/me", null, cookies(res)).body().contains(next));
        assertEquals(401, post("/refresh", "", elsewhere).statusCode());
        assertEquals(400, reset(link, NEW).statusCode());
        assertEquals(401, login(OLD).statusCode());
        email = next;
        assertEquals(200, login(OLD).statusCode());
    }

    @Test
    void everyNewAccountGetsAUsernameOfItsOwn() throws Exception {
        HttpResponse<String> res = register();
        String name = field(res, "username");
        assertTrue(name.matches("user\\d{8}"), name);
        assertTrue(res.body().contains("\"usernameChangeableAt\":null"));
        assertEquals(200, post("/login", loginBody(name, OLD), "").statusCode());
        assertEquals(200, post("/login", loginBody(name.toUpperCase(), OLD), "").statusCode());

        // a name sent along is ignored
        HttpResponse<String> second = post("/register",
                "{\"email\":\"second-%s\",\"password\":\"%s\",\"name\":\"Bình\",\"username\":\"toi.tu.chon\"}".formatted(email, OLD), "");
        assertEquals(201, second.statusCode());
        assertTrue(field(second, "username").matches("user\\d{8}"));
        assertNotEquals(name, field(second, "username"));

        service.createOrResetAdmin("admin-" + email, "Quản trị", OLD);
        assertTrue(users.findByEmail("admin-" + email).orElseThrow().getUsername().matches("user\\d{8}"));

        HttpResponse<String> wrongPassword = post("/login", loginBody(name, "sai-mat-khau"), "");
        HttpResponse<String> unknownName = post("/login", loginBody(freshName(), OLD), "");
        assertEquals(401, wrongPassword.statusCode());
        assertEquals(401, unknownName.statusCode());
        assertEquals(field(wrongPassword, "message"), field(unknownName, "message"));
    }

    @Test
    void aUsernameIsChangedOnceInThreeMonths() throws Exception {
        String here = cookies(register());
        String elsewhere = cookies(login(OLD));
        String current = users.findByEmail(email).orElseThrow().getUsername();
        String first = freshName();
        String second = freshName();
        String taken = freshName();
        String owner = cookies(post("/register", registerBody("owner-" + email, OLD), ""));
        assertEquals(200, send("PUT", "/me/username", usernameChange(taken, OLD), owner).statusCode());

        assertEquals(401, send("PUT", "/me/username", usernameChange(first, OLD), "").statusCode());
        assertEquals(400, send("PUT", "/me/username", usernameChange(first, "sai-mat-khau"), here).statusCode());
        for (String bad : new String[] {"ab", "a@b.com", "có dấu", "hai từ", "x".repeat(31), "a-b", "user123", "USER00000001"}) {
            HttpResponse<String> res = send("PUT", "/me/username", usernameChange(bad, OLD), here);
            assertEquals(400, res.statusCode(), bad);
            assertTrue(res.body().contains("INVALID_USERNAME"), bad);
        }
        assertEquals(409, send("PUT", "/me/username", usernameChange(taken.toUpperCase(), OLD), here).statusCode());
        // the name in use is not a change, even the one the service made
        assertEquals(200, send("PUT", "/me/username", usernameChange(current, OLD), here).statusCode());

        HttpResponse<String> changed = send("PUT", "/me/username", usernameChange(" " + first.toUpperCase() + " ", OLD), here);
        assertEquals(200, changed.statusCode());
        assertEquals(first, field(changed, "username"));
        assertEquals(401, post("/login", loginBody(current, OLD), "").statusCode());
        assertEquals(200, post("/login", loginBody(first, OLD), "").statusCode());
        assertEquals(200, post("/refresh", "", elsewhere).statusCode()); // other devices stay signed in

        Instant until = Instant.parse(field(send("GET", "/me", null, here), "usernameChangeableAt"));
        assertTrue(until.isAfter(Instant.now().plus(80, ChronoUnit.DAYS)));
        HttpResponse<String> soon = send("PUT", "/me/username", usernameChange(second, OLD), here);
        assertEquals(400, soon.statusCode());
        assertTrue(soon.body().contains("USERNAME_CHANGE_TOO_SOON"));
        assertTrue(soon.body().contains(DateTimeFormatter.ofPattern("dd/MM/yyyy").withZone(ZoneId.of("Asia/Ho_Chi_Minh")).format(until)));
        assertEquals(200, send("PUT", "/me/username", usernameChange(first, OLD), here).statusCode());

        // four months later
        User user = users.findByEmail(email).orElseThrow();
        user.setUsernameChangedAt(Instant.now().minus(124, ChronoUnit.DAYS));
        users.save(user);
        assertTrue(send("GET", "/me", null, here).body().contains("\"usernameChangeableAt\":null"));
        assertEquals(200, send("PUT", "/me/username", usernameChange(second, OLD), here).statusCode());
    }

    @Test
    void newPasswordsMustBeStrongButOldWeakOnesStillSignIn() throws Exception {
        for (String weak : new String[] {"Ab1!xyz", "abcdefg1!", "Abcdefgh!", "Abcdefg12", "Abc defg1!"}) {
            HttpResponse<String> res = post("/register", registerBody(email, weak), "");
            assertEquals(400, res.statusCode(), weak);
            assertTrue(res.body().contains("WEAK_PASSWORD"), weak);
        }
        String session = cookies(post("/register", registerBody(email, "Đề-thi-9"), ""));
        assertTrue(post("/change-password", changeBody("Đề-thi-9", "matkhaumoi"), session).body().contains("WEAK_PASSWORD"));

        // a password from before the rules
        User user = users.findByEmail(email).orElseThrow();
        user.setPasswordHash(encoder.encode("123456"));
        users.save(user);
        assertEquals(200, login("123456").statusCode());
    }

    @Test
    void theCurrentAndPreviousPasswordsCannotBeChosenAgain() throws Exception {
        String session = cookies(register());
        assertReused(post("/change-password", changeBody(OLD, OLD), session));
        session = cookies(post("/change-password", changeBody(OLD, NEW), session));
        assertReused(post("/change-password", changeBody(NEW, OLD), session));

        String link = service.createLink(email).replaceAll(".*token=", "");
        assertReused(reset(link, OLD));
        assertReused(reset(link, NEW));
        assertEquals(200, reset(link, "Mat-khau-thu-3").statusCode()); // the link survived the refusals

        // two changes back is free again
        session = cookies(login("Mat-khau-thu-3"));
        assertEquals(200, post("/change-password", changeBody("Mat-khau-thu-3", OLD), session).statusCode());
    }

    @Test
    void anAdministratorSuspendsAndLocksAccounts() throws Exception {
        String student = cookies(register());
        long id = users.findByEmail(email).orElseThrow().getId();
        String adminEmail = "admin-" + email;
        service.createOrResetAdmin(adminEmail, "Quản trị", OLD);
        long adminId = users.findByEmail(adminEmail).orElseThrow().getId();
        String admin = cookies(post("/login", loginBody(adminEmail, OLD), ""));
        String until = Instant.now().plus(2, ChronoUnit.DAYS).toString();

        assertEquals(401, setStatus(id, "LOCKED", null, "Spam", "").statusCode());
        assertEquals(403, setStatus(id, "LOCKED", null, "Spam", student).statusCode());
        assertEquals(403, send("GET", "/admin/users", null, student).statusCode());
        assertEquals(404, setStatus(999_999_999L, "LOCKED", null, "Spam", admin).statusCode());
        assertTrue(setStatus(adminId, "LOCKED", null, "Tự khóa", admin).body().contains("CANNOT_CHANGE_ADMIN"));
        assertEquals(400, setStatus(id, "LOCKED", null, "  ", admin).statusCode());
        assertEquals(400, setStatus(id, "LOCKED", null, "x".repeat(301), admin).statusCode());
        assertEquals(400, setStatus(id, "SUSPENDED", null, "Spam", admin).statusCode());
        assertEquals(400, setStatus(id, "SUSPENDED", Instant.now().minusSeconds(5).toString(), "Spam", admin).statusCode());
        assertEquals(400, setStatus(id, "SUSPENDED", "2100-01-01T00:00:00Z", "Spam", admin).statusCode());
        assertEquals(200, send("GET", "/me", null, student).statusCode());

        HttpResponse<String> suspended = setStatus(id, "SUSPENDED", until, " Đăng quảng cáo ", admin);
        assertEquals(200, suspended.statusCode(), suspended.body());
        assertEquals("SUSPENDED", field(suspended, "status"));
        assertEquals("Đăng quảng cáo", field(suspended, "statusReason"));

        // signed out everywhere, and the access token stops working at once
        for (String path : new String[] {"/me", "/profile", "/saved", "/avatar", "/notifications"}) {
            assertEquals(401, send("GET", path, null, student).statusCode(), path);
        }
        assertEquals(401, post("/refresh", "", student).statusCode());
        HttpResponse<String> refused = login(OLD);
        assertEquals(403, refused.statusCode());
        assertTrue(refused.body().contains("ACCOUNT_SUSPENDED") && refused.body().contains("Đăng quảng cáo"));
        HttpResponse<String> guess = login("sai-mat-khau");
        assertEquals(401, guess.statusCode());
        assertFalse(guess.body().contains("Đăng quảng cáo"));
        // the address contains the student's, so a search for it finds both accounts
        assertTrue(send("GET", "/admin/users?status=SUSPENDED&q=" + email, null, admin).body().contains("\"total\":1"));
        assertTrue(send("GET", "/admin/users?status=ACTIVE&q=" + email, null, admin).body().contains("\"total\":1"));

        // the suspension runs out by itself
        User user = users.findById(id).orElseThrow();
        user.setSuspendedUntil(Instant.now().minusSeconds(1));
        users.save(user);
        assertTrue(send("GET", "/admin/users?status=SUSPENDED&q=" + email, null, admin).body().contains("\"total\":0"));
        HttpResponse<String> listed = send("GET", "/admin/users?status=ACTIVE&q=" + email, null, admin);
        assertTrue(listed.body().contains("\"total\":2"));
        assertFalse(listed.body().contains("Đăng quảng cáo"));
        HttpResponse<String> back = login(OLD);
        assertEquals(200, back.statusCode());
        assertEquals(401, post("/refresh", "", student).statusCode()); // ended sessions stay ended

        HttpResponse<String> lock = setStatus(id, "LOCKED", until, "Gian lận", admin);
        assertEquals(200, lock.statusCode());
        assertTrue(lock.body().contains("\"suspendedUntil\":null"));
        HttpResponse<String> locked = login(OLD);
        assertEquals(403, locked.statusCode());
        assertTrue(locked.body().contains("ACCOUNT_LOCKED") && locked.body().contains("Gian lận"));
        assertEquals(401, send("GET", "/me", null, cookies(back)).statusCode());

        assertEquals(200, setStatus(id, "ACTIVE", null, null, admin).statusCode());
        assertEquals(200, login(OLD).statusCode());

        // made an administrator on the server, a blocked account works again
        setStatus(id, "LOCKED", null, "Gian lận", admin);
        service.createOrResetAdmin(email, "bỏ qua", NEW);
        assertEquals(200, login(NEW).statusCode());
    }

    @Test
    void theAdminListSearchesAndPages() throws Exception {
        String tag = "tim" + UUID.randomUUID().toString().substring(0, 8);
        for (int i = 0; i < 3; i++) {
            post("/register", "{\"email\":\"%d-%s\",\"password\":\"%s\",\"name\":\"%s_%d\"}".formatted(i, email, OLD, tag, i), "");
        }
        service.createOrResetAdmin(email, "Quản trị", OLD);
        String admin = cookies(login(OLD));

        HttpResponse<String> first = send("GET", "/admin/users?size=2&q=" + tag.toUpperCase(), null, admin);
        assertTrue(first.body().contains("\"total\":3") && first.body().contains("\"size\":2"), first.body());
        assertTrue(first.body().contains(tag + "_2") && !first.body().contains(tag + "_0"));
        HttpResponse<String> next = send("GET", "/admin/users?size=2&page=1&status=&q=" + tag, null, admin);
        assertTrue(next.body().contains(tag + "_0") && next.body().contains("\"page\":1"));
        String username = users.findByEmail("1-" + email).orElseThrow().getUsername();
        assertTrue(send("GET", "/admin/users?q=" + username, null, admin).body().contains("1-" + email));
        // "%" and "_" are searched for as they are
        assertTrue(send("GET", "/admin/users?q=%25", null, admin).body().contains("\"total\":0"));
        assertTrue(send("GET", "/admin/users?q=" + tag + "_1", null, admin).body().contains("\"total\":1"));
    }

    private void assertReused(HttpResponse<String> res) {
        assertEquals(400, res.statusCode());
        assertTrue(res.body().contains("PASSWORD_REUSED"), res.body());
    }

    private static String freshName() {
        return "u." + UUID.randomUUID().toString().substring(0, 8);
    }

    private static String registerBody(String address, String password) {
        return "{\"email\":\"%s\",\"password\":\"%s\",\"name\":\"An\"}".formatted(address, password);
    }

    private static String usernameChange(String username, String password) {
        return "{\"username\":\"%s\",\"currentPassword\":\"%s\"}".formatted(username, password);
    }

    private HttpResponse<String> setStatus(long id, String status, String until, String reason, String cookies) throws Exception {
        String body = "{\"status\":\"%s\",\"until\":%s,\"reason\":%s}".formatted(status, quoted(until), quoted(reason));
        return send("PUT", "/admin/users/" + id + "/status", body, cookies);
    }

    private static String quoted(String value) {
        return value == null ? "null" : "\"" + value + "\"";
    }

    private static String field(HttpResponse<String> res, String name) {
        Matcher found = Pattern.compile("\"" + name + "\":\"([^\"]*)\"").matcher(res.body());
        assertTrue(found.find(), name + " in " + res.body());
        return found.group(1);
    }

    private static String emailChange(String address, String password) {
        return "{\"email\":\"%s\",\"currentPassword\":\"%s\"}".formatted(address, password);
    }

    @Test
    void administratorsNeedALongerPassword() throws Exception {
        service.createOrResetAdmin(email, "Quản trị", OLD);
        String admin = cookies(login(OLD));
        assertEquals(400, post("/change-password", changeBody(OLD, "Ngan-qu1"), admin).statusCode());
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
