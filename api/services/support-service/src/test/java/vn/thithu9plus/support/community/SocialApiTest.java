package vn.thithu9plus.support.community;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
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
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** Friends, blocking and messages over HTTP with the real migrations; only auth-service is replaced. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(CommunityApiTest.FakeAccounts.class)
class SocialApiTest {

    private static final String SECRET = "test-secret-test-secret-test-secret-123";
    private static final long AN = 1, BINH = 2, CHI = 3, DUNG = 4, ADMIN = 9;
    private static final String PNG = "data:image/png;base64," + Base64.getEncoder().encodeToString(
            new byte[]{(byte) 0x89, 'P', 'N', 'G', 13, 10, 26, 10, 0, 0});
    private static final String SOCIAL = "/api/support/social";
    private static final String COMMUNITY = "/api/support/community";

    @DynamicPropertySource
    static void properties(DynamicPropertyRegistry properties) throws Exception {
        String mysql = System.getenv("TEST_MYSQL");
        properties.add("spring.datasource.url", () -> mysql == null
                ? "jdbc:h2:mem:social;MODE=MySQL;DATABASE_TO_LOWER=TRUE;CASE_INSENSITIVE_IDENTIFIERS=TRUE"
                : "jdbc:mysql://" + mysql + "/social_test?createDatabaseIfNotExist=true&allowPublicKeyRetrieval=true&useSSL=false");
        properties.add("spring.datasource.username", () -> mysql == null ? "sa" : "root");
        properties.add("spring.datasource.password", () -> mysql == null ? "" : System.getenv("TEST_MYSQL_PASSWORD"));
        properties.add("app.jwt.secret", () -> SECRET);
        String uploads = Files.createTempDirectory("social-test").toString();
        properties.add("app.upload.dir", () -> uploads);
    }

    @Autowired
    Environment environment;
    @Autowired
    JdbcClient jdbc;

    private final HttpClient http = HttpClient.newHttpClient();
    private final ObjectMapper json = new ObjectMapper();

    private static void account(long id, String name, String status) {
        CommunityApiTest.ACCOUNTS.put(id, new Member(id, name, id == ADMIN ? "ADMIN" : "USER", status,
                Instant.now().minus(90, ChronoUnit.DAYS), false));
    }

    @BeforeEach
    void setUp() {
        List.of("community_posts", "community_answers", "community_comments", "community_likes", "community_saves",
                        "community_views", "community_files", "community_notices", "social_friendships", "social_blocks",
                        "social_settings", "social_conversations", "social_conversation_states", "social_messages",
                        "social_deleted_messages", "social_attempts")
                .forEach(t -> jdbc.sql("DELETE FROM " + t).update());
        CommunityApiTest.ACCOUNTS.clear();
        CommunityApiTest.FRIENDS_ONLY.clear();
        account(AN, "An", "ACTIVE");
        account(BINH, "Bình", "ACTIVE");
        account(CHI, "Chi", "ACTIVE");
        account(DUNG, "Dũng", "ACTIVE");
        account(ADMIN, "Quản trị", "ACTIVE");
    }

    private record Reply(int status, JsonNode body) {
        String code() {
            return body.path("code").asText();
        }
    }

    private HttpResponse<String> raw(Long user, String method, String path, Object body) throws Exception {
        HttpRequest.Builder request = HttpRequest.newBuilder(URI.create(
                "http://localhost:" + environment.getProperty("local.server.port") + path));
        if (user != null) {
            String token = new JwtUtil(SECRET).issue(Map.of("id", user, "role", user == ADMIN ? "ADMIN" : "USER"), 60_000);
            request.header("Cookie", "auth_token=" + token);
        }
        request.header("Content-Type", "application/json").method(method, body == null
                ? HttpRequest.BodyPublishers.noBody()
                : HttpRequest.BodyPublishers.ofString(json.writeValueAsString(body)));
        return http.send(request.build(), HttpResponse.BodyHandlers.ofString());
    }

    private Reply send(long user, String method, String path, Object body) throws Exception {
        HttpResponse<String> response = raw(user, method, path, body);
        return new Reply(response.statusCode(), response.body().isEmpty() ? json.nullNode() : json.readTree(response.body()));
    }

    private JsonNode ok(long user, String method, String path, Object body) throws Exception {
        Reply reply = send(user, method, path, body);
        assertTrue(reply.status() < 300, method + " " + path + " -> " + reply.status() + " " + reply.body());
        return reply.body();
    }

    private JsonNode social(long user, String method, String path) throws Exception {
        return ok(user, method, SOCIAL + path, null);
    }

    private JsonNode get(long user, String path) throws Exception {
        return social(user, "GET", path);
    }

    private void befriend(long a, long b) throws Exception {
        social(a, "PUT", "/requests/" + b);
        social(b, "POST", "/requests/" + a + "/accept");
    }

    private long talk(long a, long b) throws Exception {
        return social(a, "PUT", "/conversations/with/" + b).path("id").asLong();
    }

    private long say(long user, long conversation, String text) throws Exception {
        return ok(user, "POST", SOCIAL + "/conversations/" + conversation + "/messages", Map.of("text", text)).path("id").asLong();
    }

    private String notices(long user) throws Exception {
        return ok(user, "GET", COMMUNITY + "/notifications", null).toString();
    }

    private long post(long user, String content) throws Exception {
        return ok(user, "POST", COMMUNITY + "/posts", Map.of("content", content)).path("id").asLong();
    }

    @Test
    void everyAddressNeedsSigningIn() throws Exception {
        for (String[] r : new String[][]{
                {"GET", "/counts"}, {"GET", "/members?q=an"}, {"GET", "/members/1"}, {"GET", "/friends"}, {"DELETE", "/friends/1"},
                {"GET", "/requests"}, {"GET", "/suggestions"}, {"PUT", "/requests/1"}, {"DELETE", "/requests/1"},
                {"POST", "/requests/1/accept"}, {"POST", "/requests/1/decline"}, {"GET", "/blocks"}, {"PUT", "/blocks/1"},
                {"DELETE", "/blocks/1"}, {"GET", "/conversations"},
                {"PUT", "/conversations/with/1"}, {"GET", "/conversations/1"}, {"POST", "/conversations/1/messages"},
                {"POST", "/conversations/1/read"}, {"PUT", "/conversations/1/state"}, {"POST", "/messages/1/recall"},
                {"DELETE", "/messages/1"}}) {
            assertEquals(401, raw(null, r[0], SOCIAL + r[1], null).statusCode(), r[0] + " " + r[1]);
        }
    }

    @Test
    void friendshipFromRequestToUnfriend() throws Exception {
        assertEquals("sent", social(AN, "PUT", "/requests/" + BINH).path("state").asText());
        assertEquals("ALREADY", send(AN, "PUT", SOCIAL + "/requests/" + BINH, null).code());
        assertEquals("ALREADY", send(BINH, "PUT", SOCIAL + "/requests/" + AN, null).code());
        assertEquals("OWN_ACCOUNT", send(AN, "PUT", SOCIAL + "/requests/" + AN, null).code());
        assertEquals("MEMBER_NOT_FOUND", send(AN, "PUT", SOCIAL + "/requests/555", null).code());
        assertEquals(1, get(BINH, "/counts").path("requests").asInt());
        assertEquals(0, get(AN, "/counts").path("requests").asInt());
        assertEquals(AN, get(BINH, "/requests").path("received").get(0).path("member").path("id").asLong());
        assertEquals(BINH, get(AN, "/requests").path("sent").get(0).path("member").path("id").asLong());
        assertTrue(notices(BINH).contains("An đã gửi cho bạn lời mời kết bạn") && notices(BINH).contains("/hoi-dap/ban-be/loi-moi"));

        // taken back: the bell forgets it
        assertEquals("none", social(AN, "DELETE", "/requests/" + BINH).path("state").asText());
        assertFalse(notices(BINH).contains("lời mời kết bạn"));
        assertEquals("NO_REQUEST", send(BINH, "POST", SOCIAL + "/requests/" + AN + "/accept", null).code());

        social(AN, "PUT", "/requests/" + BINH);
        assertEquals("none", social(BINH, "POST", "/requests/" + AN + "/decline").path("state").asText());

        befriend(AN, BINH);
        assertEquals("friends", get(AN, "/members/" + BINH).path("state").asText());
        assertEquals("Bình", get(AN, "/friends").get(0).path("member").path("name").asText());
        assertEquals("An", get(BINH, "/friends").get(0).path("member").path("name").asText());
        assertTrue(notices(AN).contains("Bình đã chấp nhận lời mời kết bạn của bạn") && notices(AN).contains("/hoi-dap/thanh-vien/" + BINH));
        assertFalse(notices(BINH).contains("đã gửi cho bạn lời mời"));

        assertEquals("none", social(BINH, "DELETE", "/friends/" + AN).path("state").asText());
        assertEquals(0, get(AN, "/friends").size());

        // nothing about anyone but their public face
        String seen = get(AN, "/members?q=Bì").toString();
        assertTrue(seen.contains("Bình"), seen);
        assertFalse(seen.contains("status") || seen.contains("@") || seen.contains("ACTIVE"), seen);
        assertEquals(0, get(AN, "/members?q=B").size());
    }

    @Test
    void friendListsSuggestionsAndWhatAPageShows() throws Exception {
        befriend(AN, BINH);
        // a friend list is for friends; nothing keeps requests or messages away
        assertEquals("PRIVATE_LIST", send(CHI, "GET", SOCIAL + "/friends?user=" + AN, null).code());
        assertEquals(1, get(BINH, "/friends?user=" + AN).size());
        assertTrue(get(CHI, "/members/" + AN).path("problem").isNull());
        say(CHI, talk(CHI, AN), "Chào An");

        // a friend's friend is suggested first
        befriend(CHI, BINH);
        post(DUNG, "Mình mới vào, chào mọi người");
        JsonNode offered = get(CHI, "/suggestions");
        assertEquals(AN, offered.get(0).path("member").path("id").asLong());
        assertEquals(1, offered.get(0).path("mutualCount").asInt());
        assertEquals(DUNG, offered.get(1).path("member").path("id").asLong());
        assertEquals("Bình", get(CHI, "/members/" + AN).path("mutualNames").get(0).asText());
        assertEquals("sent", social(CHI, "PUT", "/requests/" + AN).path("state").asText());

        // the bio is for everyone; links and the birth date only for those the member chose
        CommunityApiTest.FRIENDS_ONLY.add(AN);
        JsonNode friendSees = ok(BINH, "GET", COMMUNITY + "/members/" + AN, null).path("about");
        assertEquals("05/09/2008", friendSees.path("birthDate").asText());
        assertEquals("an.nguyen", friendSees.path("facebook").asText());
        JsonNode othersSee = ok(DUNG, "GET", COMMUNITY + "/members/" + AN, null).path("about");
        assertEquals("Ôn khối A", othersSee.path("bio").asText());
        assertTrue(othersSee.path("birthDate").isNull() && othersSee.path("facebook").isNull(), othersSee.toString());
    }

    @Test
    void blockingWorksBothWaysAndInTheCommunity() throws Exception {
        befriend(AN, BINH);
        long mine = post(BINH, "Bài của Bình");
        long theirs = post(AN, "Bài của An");
        long other = post(CHI, "Bài của Chi");
        JsonNode thread = ok(AN, "POST", COMMUNITY + "/posts/" + other + "/answers", Map.of("content", "Câu trả lời của An đây nhé"));
        long answer = thread.get(0).path("id").asLong();
        ok(AN, "POST", COMMUNITY + "/answers/" + answer + "/comments", Map.of("content", "An bình luận"));
        long conversation = talk(BINH, AN);
        say(AN, conversation, "Chào Bình");

        assertEquals("blocked", social(BINH, "PUT", "/blocks/" + AN).path("state").asText());
        assertEquals(0, get(AN, "/friends").size());
        assertTrue(get(BINH, "/members/" + AN).path("blockedByMe").asBoolean());
        assertFalse(get(AN, "/members/" + BINH).path("blockedByMe").asBoolean());
        assertEquals("An", get(BINH, "/blocks").get(0).path("member").path("name").asText());
        assertEquals("BLOCKED", send(AN, "PUT", SOCIAL + "/requests/" + BINH, null).code());
        assertEquals("BLOCKED", send(AN, "POST", SOCIAL + "/conversations/" + conversation + "/messages", Map.of("text", "này")).code());
        assertEquals("BLOCKED", send(BINH, "POST", SOCIAL + "/conversations/" + conversation + "/messages", Map.of("text", "này")).code());
        // the old talk stays readable, and no longer asks to be read
        assertEquals(1, get(BINH, "/conversations/" + conversation).path("messages").size());
        assertEquals(0, get(BINH, "/counts").path("messages").asInt());
        assertFalse(notices(BINH).contains("đã nhắn tin"));
        assertEquals(0, get(BINH, "/members?q=An").size());

        // neither sees the other's posts, answers or comments
        String list = ok(BINH, "GET", COMMUNITY + "/posts", null).toString();
        assertTrue(list.contains("Bài của Chi") && !list.contains("Bài của An"), list);
        assertFalse(ok(AN, "GET", COMMUNITY + "/posts", null).toString().contains("Bài của Bình"));
        assertEquals(404, send(AN, "GET", COMMUNITY + "/posts/" + mine, null).status());
        assertEquals(404, send(BINH, "GET", COMMUNITY + "/posts/" + theirs, null).status());
        assertEquals(404, send(AN, "PUT", COMMUNITY + "/posts/" + mine + "/like", null).status());
        assertEquals(404, send(AN, "POST", COMMUNITY + "/posts/" + mine + "/answers", Map.of("content", "Trả lời được không nhỉ")).status());
        assertEquals(0, ok(BINH, "GET", COMMUNITY + "/posts/" + other + "/answers", null).size());
        assertEquals(404, send(BINH, "PUT", COMMUNITY + "/answers/" + answer + "/like", null).status());
        assertEquals(404, send(BINH, "POST", COMMUNITY + "/answers/" + answer + "/comments", Map.of("content", "hi")).status());
        assertEquals(0, ok(BINH, "GET", COMMUNITY + "/posts/" + other, null).path("answerCount").asInt());
        // others see everything as before
        assertEquals(1, ok(CHI, "GET", COMMUNITY + "/posts/" + other + "/answers", null).size());
        // the one who was blocked finds nobody there; the other can still reach the page to undo it
        assertEquals(404, send(AN, "GET", COMMUNITY + "/members/" + BINH, null).status());
        ok(BINH, "GET", COMMUNITY + "/members/" + AN, null);
        // an administrator keeps seeing what there is to moderate
        social(BINH, "PUT", "/blocks/" + ADMIN);
        ok(ADMIN, "GET", COMMUNITY + "/posts/" + mine, null);

        social(BINH, "DELETE", "/blocks/" + AN);
        ok(BINH, "GET", COMMUNITY + "/posts/" + theirs, null);
        say(AN, conversation, "Lại chào");
    }

    @Test
    void privateMessages() throws Exception {
        long conversation = talk(AN, BINH);
        assertEquals(conversation, talk(BINH, AN));
        assertEquals(0, get(AN, "/conversations").size());

        long first = say(AN, conversation, "Chào Bình");
        say(AN, conversation, "Đề hôm qua khó nhỉ");
        assertEquals(1, get(BINH, "/counts").path("messages").asInt());
        assertEquals(2, get(BINH, "/conversations").get(0).path("unread").asInt());
        assertEquals(0, get(AN, "/conversations").get(0).path("unread").asInt());
        String bell = notices(BINH);
        assertTrue(bell.contains("An đã nhắn tin cho bạn") && bell.contains("/tin-nhan/" + conversation), bell);
        assertEquals(1, ok(BINH, "GET", COMMUNITY + "/notifications", null).path("items").size());
        assertFalse(bell.contains("Chào Bình"), "the bell does not repeat what was said");

        // nobody else, an administrator included
        for (long outsider : new long[]{CHI, ADMIN}) {
            assertEquals(404, send(outsider, "GET", SOCIAL + "/conversations/" + conversation, null).status());
            assertEquals(404, send(outsider, "POST", SOCIAL + "/conversations/" + conversation + "/messages", Map.of("text", "x")).status());
            assertEquals(404, send(outsider, "DELETE", SOCIAL + "/messages/" + first, null).status());
            assertEquals(404, send(outsider, "POST", SOCIAL + "/messages/" + first + "/recall", null).status());
            assertEquals(0, get(outsider, "/conversations").size());
        }

        // reading
        assertEquals(0, get(AN, "/conversations/" + conversation).path("seenId").asLong());
        social(BINH, "POST", "/conversations/" + conversation + "/read");
        assertEquals(0, get(BINH, "/counts").path("messages").asInt());
        assertEquals(0, ok(BINH, "GET", COMMUNITY + "/notifications", null).path("unread").asInt());
        assertTrue(get(AN, "/conversations/" + conversation).path("seenId").asLong() > first);

        // a reply quotes what it answers; only the latest few are sent until more are asked for
        ok(BINH, "POST", SOCIAL + "/conversations/" + conversation + "/messages", Map.of("text", "Ừ, chào An", "replyToId", first));
        JsonNode page = get(AN, "/conversations/" + conversation + "?size=2");
        assertEquals(2, page.path("messages").size());
        assertTrue(page.path("hasMore").asBoolean());
        assertEquals("Chào Bình", page.path("messages").get(1).path("replyTo").path("text").asText());
        assertFalse(page.path("messages").get(1).path("mine").asBoolean());

        assertEquals("CONTENT_TOO_SHORT", send(AN, "POST", SOCIAL + "/conversations/" + conversation + "/messages", Map.of("text", "  ")).code());
        assertEquals("CONTENT_TOO_LONG", send(AN, "POST", SOCIAL + "/conversations/" + conversation + "/messages",
                Map.of("text", "a".repeat(2001))).code());

        // a picture is for the two of them only
        String file = ok(AN, "POST", COMMUNITY + "/files", Map.of("name", "bai.png", "data", PNG)).path("id").asText();
        assertEquals("UNKNOWN_FILE", send(BINH, "POST", SOCIAL + "/conversations/" + conversation + "/messages",
                Map.of("fileId", file)).code());
        JsonNode picture = ok(AN, "POST", SOCIAL + "/conversations/" + conversation + "/messages", Map.of("fileId", file));
        assertEquals("/api/support/community/files/" + file, picture.path("image").path("url").asText());
        assertEquals(200, raw(BINH, "GET", COMMUNITY + "/files/" + file, null).statusCode());
        assertEquals(404, raw(CHI, "GET", COMMUNITY + "/files/" + file, null).statusCode());
        assertEquals(404, raw(ADMIN, "GET", COMMUNITY + "/files/" + file, null).statusCode());
        String text = ok(AN, "POST", COMMUNITY + "/files", Map.of("name", "a.txt",
                "data", "data:text/plain;base64," + Base64.getEncoder().encodeToString("abc".getBytes()))).path("id").asText();
        assertEquals("INVALID_FILE", send(AN, "POST", SOCIAL + "/conversations/" + conversation + "/messages", Map.of("fileId", text)).code());

        // taking back: for both, words and picture
        long pictureId = picture.path("id").asLong();
        assertEquals("NOT_YOURS", send(BINH, "POST", SOCIAL + "/messages/" + pictureId + "/recall", null).code());
        social(AN, "POST", "/messages/" + pictureId + "/recall");
        social(AN, "POST", "/messages/" + first + "/recall");
        assertEquals(404, raw(BINH, "GET", COMMUNITY + "/files/" + file, null).statusCode());
        JsonNode after = get(BINH, "/conversations/" + conversation);
        assertFalse(after.toString().contains("Chào Bình"), after.toString());
        assertTrue(after.path("messages").get(0).path("recalled").asBoolean());

        // deleting is only for oneself
        int before = after.path("messages").size();
        social(BINH, "DELETE", "/messages/" + first);
        assertEquals(before - 1, get(BINH, "/conversations/" + conversation).path("messages").size());
        assertEquals(before, get(AN, "/conversations/" + conversation).path("messages").size());

        // sharing a post: its title while it can be opened
        long shared = post(CHI, "Mẹo làm bài nhanh");
        ok(AN, "POST", SOCIAL + "/conversations/" + conversation + "/messages", Map.of("postId", shared));
        JsonNode last = get(BINH, "/conversations").get(0).path("last");
        assertEquals("Mẹo làm bài nhanh", last.path("post").path("title").asText());
        ok(CHI, "DELETE", COMMUNITY + "/posts/" + shared, null);
        last = get(BINH, "/conversations").get(0).path("last");
        assertTrue(last.path("post").isNull() && last.path("postGone").asBoolean());
        assertEquals(404, send(AN, "POST", SOCIAL + "/conversations/" + conversation + "/messages", Map.of("postId", shared)).status());

        // hiding, until something new is said; pinning keeps a conversation on top
        ok(BINH, "PUT", SOCIAL + "/conversations/" + conversation + "/state", Map.of("hidden", true));
        assertEquals(0, get(BINH, "/conversations").size());
        assertEquals(1, get(AN, "/conversations").size());
        say(AN, conversation, "Còn đó không?");
        assertEquals(1, get(BINH, "/conversations").size());
        long second = talk(BINH, CHI);
        say(CHI, second, "Chào");
        assertEquals(second, get(BINH, "/conversations").get(0).path("id").asLong());
        ok(BINH, "PUT", SOCIAL + "/conversations/" + conversation + "/state", Map.of("pinned", true));
        assertEquals(conversation, get(BINH, "/conversations").get(0).path("id").asLong());
        social(BINH, "POST", "/conversations/" + conversation + "/read");
        social(BINH, "POST", "/conversations/" + second + "/read");
        ok(BINH, "PUT", SOCIAL + "/conversations/" + second + "/state", Map.of("unread", true));
        assertEquals(1, get(BINH, "/counts").path("messages").asInt());
    }

    @Test
    void onlyAccountsInUseCanBeReached() throws Exception {
        long conversation = talk(AN, CHI);
        say(AN, conversation, "Chào Chi");
        social(DUNG, "PUT", "/requests/" + BINH);
        for (String status : new String[]{"SUSPENDED", "LOCKED"}) {
            account(CHI, "Chi", status);
            account(DUNG, "Dũng", status);
            assertEquals("UNAVAILABLE", send(AN, "PUT", SOCIAL + "/requests/" + CHI, null).code());
            assertEquals("UNAVAILABLE", send(BINH, "PUT", SOCIAL + "/conversations/with/" + CHI, null).code());
            assertEquals("UNAVAILABLE", send(AN, "POST", SOCIAL + "/conversations/" + conversation + "/messages", Map.of("text", "x")).code());
            assertEquals("UNAVAILABLE", send(BINH, "POST", SOCIAL + "/requests/" + DUNG + "/accept", null).code());
            assertTrue(get(AN, "/members/" + CHI).path("problem").asText().contains("không nhận"));
            // what was said stays readable, and the answer does not tell why nothing can be sent
            String chat = get(AN, "/conversations/" + conversation).toString();
            assertTrue(chat.contains("Chào Chi") && chat.contains("không nhận") && !chat.contains(status), chat);
        }
    }

    @Test
    void blockedAccountsMayReadButNotSend() throws Exception {
        long conversation = talk(AN, CHI);
        say(AN, conversation, "Chào Chi");
        social(BINH, "PUT", "/requests/" + CHI);
        for (String status : new String[]{"SUSPENDED", "LOCKED"}) {
            account(CHI, "Chi", status);
            assertEquals("ACCOUNT_BLOCKED", send(CHI, "POST", SOCIAL + "/conversations/" + conversation + "/messages", Map.of("text", "x")).code());
            assertEquals("ACCOUNT_BLOCKED", send(CHI, "PUT", SOCIAL + "/requests/" + AN, null).code());
            assertEquals("ACCOUNT_BLOCKED", send(CHI, "POST", SOCIAL + "/requests/" + BINH + "/accept", null).code());
            assertEquals("ACCOUNT_BLOCKED", send(CHI, "PUT", SOCIAL + "/conversations/with/" + DUNG, null).code());
            get(CHI, "/conversations/" + conversation);
            social(CHI, "PUT", "/blocks/" + DUNG);
        }
    }

    @Test
    void sendingIsSlowedDown() throws Exception {
        long conversation = talk(AN, BINH);
        for (int i = 0; i < ChatService.PER_MINUTE; i++) {
            say(AN, conversation, "tin " + i);
        }
        assertEquals("TOO_MANY", send(AN, "POST", SOCIAL + "/conversations/" + conversation + "/messages", Map.of("text", "nữa")).code());

        for (long id = 100; id <= 100 + FriendService.REQUESTS_PER_HOUR; id++) {
            account(id, "Bạn " + id, "ACTIVE");
        }
        for (long id = 100; id < 100 + FriendService.REQUESTS_PER_HOUR; id++) {
            social(BINH, "PUT", "/requests/" + id);
            // taking a request back does not give the attempt back
            social(BINH, "DELETE", "/requests/" + id);
        }
        assertEquals("TOO_MANY", send(BINH, "PUT", SOCIAL + "/requests/" + (100 + FriendService.REQUESTS_PER_HOUR), null).code());

        // first messages to strangers
        for (long id = 100; id < 100 + ChatService.NEW_PER_HOUR; id++) {
            say(CHI, talk(CHI, id), "Chào");
        }
        long one = talk(CHI, 100 + ChatService.NEW_PER_HOUR);
        assertEquals("TOO_MANY", send(CHI, "POST", SOCIAL + "/conversations/" + one + "/messages", Map.of("text", "Chào")).code());
    }
}
