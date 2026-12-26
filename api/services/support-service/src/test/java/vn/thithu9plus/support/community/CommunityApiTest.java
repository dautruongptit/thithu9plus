package vn.thithu9plus.support.community;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.core.env.Environment;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import vn.thithu9plus.common.security.JwtUtil;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Files;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** The community over HTTP with the real migrations; only auth-service is replaced. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(CommunityApiTest.FakeAccounts.class)
class CommunityApiTest {

    private static final String SECRET = "test-secret-test-secret-test-secret-123";
    private static final long AN = 1, BINH = 2, CHI = 3, ADMIN = 9;
    private static final String PNG = "data:image/png;base64," + Base64.getEncoder().encodeToString(
            new byte[]{(byte) 0x89, 'P', 'N', 'G', 13, 10, 26, 10, 0, 0});

    @DynamicPropertySource
    static void properties(DynamicPropertyRegistry properties) throws Exception {
        String mysql = System.getenv("TEST_MYSQL");
        properties.add("spring.datasource.url", () -> mysql == null
                ? "jdbc:h2:mem:community;MODE=MySQL;DATABASE_TO_LOWER=TRUE;CASE_INSENSITIVE_IDENTIFIERS=TRUE"
                : "jdbc:mysql://" + mysql + "/community_test?createDatabaseIfNotExist=true&allowPublicKeyRetrieval=true&useSSL=false");
        properties.add("spring.datasource.username", () -> mysql == null ? "sa" : "root");
        properties.add("spring.datasource.password", () -> mysql == null ? "" : System.getenv("TEST_MYSQL_PASSWORD"));
        properties.add("app.jwt.secret", () -> SECRET);
        String uploads = Files.createTempDirectory("community-test").toString();
        properties.add("app.upload.dir", () -> uploads);
    }

    static final Map<Long, Member> ACCOUNTS = new ConcurrentHashMap<>();
    /** Members who show their profile text to friends only. */
    static final Set<Long> FRIENDS_ONLY = ConcurrentHashMap.newKeySet();

    static class Fake implements MemberDirectory {
        @Override
        public Map<Long, Member> members(Collection<Long> ids) {
            Map<Long, Member> found = new HashMap<>();
            ids.forEach(id -> {
                if (ACCOUNTS.containsKey(id)) {
                    found.put(id, ACCOUNTS.get(id));
                }
            });
            return found;
        }

        @Override
        public Optional<Member> fresh(long id) {
            return Optional.ofNullable(ACCOUNTS.get(id));
        }

        @Override
        public Optional<String> avatar(long id) {
            return id == AN ? Optional.of(PNG) : Optional.empty();
        }

        @Override
        public About about(long id, boolean friend) {
            if (id != AN) {
                return new About(null, null, null, null, null, null);
            }
            boolean chosen = friend || !FRIENDS_ONLY.contains(id);
            return new About("Ôn khối A", chosen ? "an.nguyen" : null, null, null, null, chosen ? "05/09/2008" : null);
        }

        @Override
        public List<Member> search(String words, int limit) {
            return ACCOUNTS.values().stream().filter(m -> m.name().contains(words)).toList();
        }
    }

    @TestConfiguration
    static class FakeAccounts {
        @Bean
        @Primary
        MemberDirectory fakeDirectory() {
            return new Fake();
        }
    }

    @Autowired
    Environment environment;
    @Autowired
    JdbcClient jdbc;

    private final HttpClient http = HttpClient.newHttpClient();
    private final ObjectMapper json = new ObjectMapper();

    private static Member account(long id, String name, String role, String status) {
        return new Member(id, name, role, status, Instant.now().minus(90, ChronoUnit.DAYS), id == AN);
    }

    @BeforeEach
    void setUp() {
        List.of("posts", "answers", "comments", "likes", "saves", "views", "files", "reports", "mod_log", "notices")
                .forEach(t -> jdbc.sql("DELETE FROM community_" + t).update());
        ACCOUNTS.clear();
        for (Member m : List.of(account(AN, "An", "USER", "ACTIVE"), account(BINH, "Bình", "USER", "ACTIVE"),
                account(CHI, "Chi", "USER", "ACTIVE"), account(ADMIN, "Quản trị", "ADMIN", "ACTIVE"))) {
            ACCOUNTS.put(m.id(), m);
        }
    }

    private record Reply(int status, JsonNode body) {
        String code() {
            return body.path("code").asText();
        }
    }

    private HttpResponse<String> raw(Long user, String method, String path, Object body) throws Exception {
        HttpRequest.Builder request = HttpRequest.newBuilder(URI.create(
                "http://localhost:" + environment.getProperty("local.server.port") + "/api/support/community" + path));
        if (user != null) {
            String token = new JwtUtil(SECRET).issue(Map.of("id", user, "role", user == ADMIN ? "ADMIN" : "USER"), 60_000);
            request.header("Cookie", "auth_token=" + token);
        }
        request.header("Content-Type", "application/json").method(method, body == null
                ? HttpRequest.BodyPublishers.noBody()
                : HttpRequest.BodyPublishers.ofString(json.writeValueAsString(body)));
        return http.send(request.build(), HttpResponse.BodyHandlers.ofString());
    }

    private Reply call(long user, String method, String path, Object body) throws Exception {
        HttpResponse<String> response = raw(user, method, path, body);
        return new Reply(response.statusCode(), response.body().isEmpty() ? json.nullNode() : json.readTree(response.body()));
    }

    private Reply ok(long user, String method, String path, Object body) throws Exception {
        Reply reply = call(user, method, path, body);
        assertTrue(reply.status() < 300, method + " " + path + " -> " + reply.status() + " " + reply.body());
        return reply;
    }

    private Reply get(long user, String path) throws Exception {
        return ok(user, "GET", path, null);
    }

    private long post(long user, String content, Object... fileIds) throws Exception {
        return ok(user, "POST", "/posts", Map.of("content", content, "fileIds", List.of(fileIds))).body().path("id").asLong();
    }

    /** Answers a post and returns the new answer's id. */
    private long answer(long user, long postId, String content) throws Exception {
        JsonNode thread = ok(user, "POST", "/posts/" + postId + "/answers", Map.of("content", content)).body();
        return thread.get(thread.size() - 1).path("id").asLong();
    }

    @Test
    void everyAddressNeedsSigningIn() throws Exception {
        for (String[] r : new String[][]{
                {"GET", "/posts"}, {"GET", "/posts/1"}, {"GET", "/posts/1/answers"}, {"GET", "/me/answers"}, {"GET", "/overview"},
                {"GET", "/members/1"}, {"GET", "/members/1/avatar"}, {"GET", "/files/1"}, {"GET", "/notifications"},
                {"GET", "/moderation/reports"}, {"GET", "/moderation/log"}, {"POST", "/posts"}, {"PUT", "/posts/1"},
                {"DELETE", "/posts/1"}, {"PUT", "/posts/1/like"}, {"PUT", "/posts/1/save"}, {"POST", "/posts/1/answers"},
                {"PUT", "/answers/1/accept"}, {"PUT", "/answers/1/verify"}, {"POST", "/answers/1/comments"},
                {"DELETE", "/comments/1"}, {"POST", "/files"}, {"POST", "/reports"}, {"POST", "/notifications/read"}}) {
            assertEquals(401, raw(null, r[0], r[1], null).statusCode(), r[0] + " " + r[1]);
        }
    }

    @Test
    void postsAnswersCommentsAndTheBell() throws Exception {
        String file = ok(AN, "POST", "/files", Map.of("name", "bai.png", "data", PNG)).body().path("id").asText();
        long post = post(AN, "Giải giúp mình câu này với\n![bai](att:" + file + ")", file);

        JsonNode listed = get(BINH, "/posts").body();
        assertEquals(1, listed.path("total").asInt());
        JsonNode first = listed.path("items").get(0);
        assertEquals("Giải giúp mình câu này với", first.path("title").asText());
        assertEquals("An", first.path("author").path("name").asText());
        assertEquals("/api/support/community/files/" + file, first.path("files").get(0).path("url").asText());

        // liking and saving
        assertEquals("OWN_CONTENT", call(AN, "PUT", "/posts/" + post + "/like", null).code());
        assertEquals(1, ok(BINH, "PUT", "/posts/" + post + "/like", null).body().path("likeCount").asInt());
        assertEquals(1, ok(BINH, "PUT", "/posts/" + post + "/like", null).body().path("likeCount").asInt());
        assertEquals(0, ok(BINH, "DELETE", "/posts/" + post + "/like", null).body().path("likeCount").asInt());
        ok(BINH, "PUT", "/posts/" + post + "/like", null);
        assertTrue(ok(BINH, "PUT", "/posts/" + post + "/save", null).body().path("saved").asBoolean());
        assertEquals(1, get(BINH, "/posts?saved=true").body().path("total").asInt());
        assertEquals(0, get(CHI, "/posts?saved=true").body().path("total").asInt());

        // answering and commenting
        assertEquals("CONTENT_TOO_SHORT", call(BINH, "POST", "/posts/" + post + "/answers", Map.of("content", "ngắn")).code());
        assertEquals(1, get(BINH, "/posts?state=unanswered").body().path("total").asInt());
        long answer = answer(BINH, post, "Bạn đặt t = x^2 rồi giải phương trình bậc hai.");
        assertEquals(0, get(BINH, "/posts?state=unanswered").body().path("total").asInt());
        assertEquals(1, get(BINH, "/posts?state=discussing").body().path("total").asInt());

        JsonNode thread = ok(AN, "POST", "/answers/" + answer + "/comments", Map.of("content", "Cảm ơn bạn")).body();
        long comment = thread.get(0).path("comments").get(0).path("id").asLong();
        thread = ok(BINH, "POST", "/answers/" + answer + "/comments", Map.of("content", "Không có gì", "parentId", comment)).body();
        long second = thread.get(0).path("comments").get(1).path("id").asLong();
        // a reply to a reply joins the same thread
        thread = ok(CHI, "POST", "/answers/" + answer + "/comments", Map.of("content", "Hay quá", "parentId", second)).body();
        assertEquals(comment, thread.get(0).path("comments").get(2).path("parentId").asLong());
        assertEquals("NOT_YOURS", call(CHI, "DELETE", "/comments/" + comment, null).code());
        thread = ok(CHI, "PUT", "/comments/" + comment + "/like", null).body();
        assertEquals(1, thread.get(0).path("comments").get(0).path("likeCount").asInt());

        // only the asker accepts, only staff verify
        assertEquals("NOT_YOURS", call(CHI, "PUT", "/answers/" + answer + "/accept", null).code());
        assertTrue(ok(AN, "PUT", "/answers/" + answer + "/accept", null).body().get(0).path("accepted").asBoolean());
        assertEquals(1, get(AN, "/posts?state=solved").body().path("total").asInt());
        assertEquals("FORBIDDEN", call(CHI, "PUT", "/answers/" + answer + "/verify", null).code());
        thread = ok(ADMIN, "PUT", "/answers/" + answer + "/verify", null).body();
        assertEquals("Quản trị", thread.get(0).path("verifiedBy").path("name").asText());
        assertEquals(1, get(AN, "/posts?state=verified").body().path("total").asInt());
        // new words have not been checked
        thread = ok(BINH, "PUT", "/answers/" + answer, Map.of("content", "Cách giải đã sửa lại cho đầy đủ hơn.")).body();
        assertFalse(thread.get(0).path("verified").asBoolean());
        ok(AN, "PUT", "/answers/" + answer + "/like", null);
        ok(ADMIN, "PUT", "/answers/" + answer + "/verify", null);

        // the bell
        JsonNode feed = get(AN, "/notifications").body();
        String all = feed.toString();
        assertTrue(all.contains("Bình đã trả lời bài viết của bạn") && all.contains("Bình đã thích bài viết của bạn")
                && all.contains("/hoi-dap/cau-hoi/" + post), all);
        assertEquals(feed.path("items").size(), feed.path("unread").asInt());
        assertTrue(get(BINH, "/notifications").body().toString().contains("đã chấp nhận câu trả lời của bạn"));
        ok(AN, "POST", "/notifications/read", Map.of("id", feed.path("items").get(0).path("id").asLong()));
        assertEquals(feed.path("unread").asInt() - 1, get(AN, "/notifications").body().path("unread").asInt());
        ok(AN, "POST", "/notifications/read", null);
        assertEquals(0, get(AN, "/notifications").body().path("unread").asInt());

        // points, the overview and the member page
        JsonNode profile = get(AN, "/members/" + BINH).body();
        assertEquals(2 + 25 + 30, profile.path("points").asInt());
        assertEquals(BINH, get(AN, "/overview").body().path("top").get(0).path("member").path("id").asLong());
        assertEquals("Ôn khối A", get(BINH, "/members/" + AN).body().path("about").path("bio").asText());
        assertEquals(1, get(AN, "/posts?author=" + AN).body().path("total").asInt());
        assertEquals("Giải giúp mình câu này với", get(BINH, "/me/answers").body().path("items").get(0).path("postTitle").asText());
        assertEquals(404, call(AN, "GET", "/members/555", null).status());

        // nothing about anyone but the public view of them
        String seen = get(BINH, "/posts/" + post).body().toString() + get(BINH, "/posts/" + post + "/answers").body();
        assertFalse(seen.contains("status") || seen.contains("@") || seen.contains("ACTIVE"), seen);
        assertEquals(1, jdbc.sql("SELECT COUNT(*) FROM community_views").query(Long.class).single());

        // files and pictures
        assertEquals(200, raw(BINH, "GET", "/files/" + file, null).statusCode());
        assertEquals("image/png", raw(BINH, "GET", "/members/" + AN + "/avatar", null).headers().firstValue("content-type").orElse(""));
        assertEquals(404, raw(AN, "GET", "/members/" + BINH + "/avatar", null).statusCode());

        // only the author edits or deletes; a deleted post and its files are gone for others
        assertEquals("NOT_YOURS", call(BINH, "PUT", "/posts/" + post, Map.of("content", "phá")).code());
        JsonNode edited = ok(AN, "PUT", "/posts/" + post, Map.of("content", "Đã tự giải được", "fileIds", List.of())).body();
        assertEquals(0, edited.path("files").size());
        assertEquals(404, raw(BINH, "GET", "/files/" + file, null).statusCode());
        ok(AN, "DELETE", "/posts/" + post, null);
        assertEquals(404, call(BINH, "GET", "/posts/" + post, null).status());
        assertEquals(404, call(BINH, "GET", "/posts/" + post + "/answers", null).status());
        assertEquals(0, get(BINH, "/posts").body().path("total").asInt());
    }

    @Test
    void theTitleIsTheFirstLineWithoutMarks() {
        assertEquals("Giải x^2 = 2*2 giúp mình", Text.headline("**Giải** $x^2 = 2*2$ giúp mình\nDòng hai"));
        assertEquals("Bài viết bằng ảnh", Text.headline("![de](att:1)"));
    }

    @Test
    void filesAreCheckedAndStayWithTheirOwner() throws Exception {
        assertEquals("INVALID_FILE", call(AN, "POST", "/files", Map.of("name", "a.png",
                "data", "data:image/png;base64," + Base64.getEncoder().encodeToString("<script>".getBytes()))).code());
        assertEquals("INVALID_FILE", call(AN, "POST", "/files", Map.of("name", "a.html", "data", "data:text/html;base64,PGI+")).code());
        String mine = ok(AN, "POST", "/files", Map.of("name", "../../a.png", "data", PNG)).body().path("id").asText();
        // path separators never reach the stored name
        assertFalse(jdbc.sql("SELECT name FROM community_files").query(String.class).single().contains("/"));
        // not yet part of a post: nobody else may read or use it
        assertEquals(404, raw(BINH, "GET", "/files/" + mine, null).statusCode());
        assertEquals("UNKNOWN_FILE", call(BINH, "POST", "/posts", Map.of("content", "x", "fileIds", List.of(mine))).code());
        assertEquals(0, get(AN, "/posts").body().path("total").asInt());
        assertEquals("CONTENT_TOO_SHORT", call(AN, "POST", "/posts", Map.of("content", "  ")).code());
    }

    @Test
    void suspendedAndLockedAccountsCannotWrite() throws Exception {
        long post = post(AN, "Câu hỏi trước khi bị khóa");
        long answer = answer(BINH, post, "Một câu trả lời đủ dài nhé.");
        for (String status : new String[]{"SUSPENDED", "LOCKED"}) {
            ACCOUNTS.put(CHI, account(CHI, "Chi", "USER", status));
            assertEquals("ACCOUNT_BLOCKED", call(CHI, "POST", "/posts", Map.of("content", "Đăng được không?")).code());
            assertEquals("ACCOUNT_BLOCKED", call(CHI, "POST", "/posts/" + post + "/answers", Map.of("content", "Trả lời được không nhỉ")).code());
            assertEquals("ACCOUNT_BLOCKED", call(CHI, "POST", "/answers/" + answer + "/comments", Map.of("content", "hi")).code());
            assertEquals(403, call(CHI, "PUT", "/posts/" + post + "/like", null).status());
        }
        ACCOUNTS.remove(CHI);
        assertEquals("ACCOUNT_BLOCKED", call(CHI, "POST", "/posts", Map.of("content", "Tài khoản không còn")).code());
    }

    @Test
    void reportsAndModeration() throws Exception {
        long post = post(AN, "Bài quảng cáo");
        Map<String, Object> report = Map.of("targetType", "post", "targetId", post, "reason", "Spam", "description", "bán khóa học");
        ok(BINH, "POST", "/reports", report);
        assertEquals("ALREADY_REPORTED", call(BINH, "POST", "/reports", report).code());
        ok(CHI, "POST", "/reports", Map.of("targetType", "user", "targetId", AN, "reason", "Spam"));
        assertEquals(403, call(BINH, "GET", "/moderation/reports", null).status());
        assertEquals(403, call(BINH, "GET", "/moderation/log", null).status());

        JsonNode open = get(ADMIN, "/moderation/reports").body();
        assertEquals(2, open.size());
        long id = 0;
        for (JsonNode r : open) {
            if (r.path("targetType").asText().equals("post")) {
                id = r.path("id").asLong();
                assertEquals("Bài quảng cáo", r.path("target").path("text").asText());
                assertEquals("Bình", r.path("reporter").path("name").asText());
            }
        }
        String path = "/moderation/reports/" + id;
        assertEquals(403, call(BINH, "POST", path, Map.of("step", "hide")).status());
        ok(ADMIN, "POST", path, Map.of("step", "hide"));
        assertEquals(404, call(BINH, "GET", "/posts/" + post, null).status());
        ok(ADMIN, "POST", path, Map.of("step", "restore"));
        get(BINH, "/posts/" + post);
        ok(ADMIN, "POST", path, Map.of("step", "lock"));
        assertEquals("LOCKED", call(BINH, "POST", "/posts/" + post + "/answers", Map.of("content", "Trả lời khi đã khóa")).code());
        ok(ADMIN, "POST", path, Map.of("step", "unlock"));
        answer(BINH, post, "Trả lời sau khi mở khóa.");
        ok(ADMIN, "POST", path, Map.of("step", "accept"));
        assertEquals(1, get(ADMIN, "/moderation/reports").body().size());
        assertEquals("accepted", get(ADMIN, "/moderation/reports?open=false").body().get(0).path("status").asText());
        assertEquals(5, get(ADMIN, "/moderation/log").body().size());
        assertTrue(get(AN, "/notifications").body().toString().contains("Quản trị viên đã xử lý nội dung"));
    }
}
