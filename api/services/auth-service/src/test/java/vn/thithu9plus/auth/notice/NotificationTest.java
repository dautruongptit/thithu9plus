package vn.thithu9plus.auth.notice;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import vn.thithu9plus.auth.user.User;
import vn.thithu9plus.auth.user.UserRepository;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;

/** Notices with the real migrations. */
@SpringBootTest
class NotificationTest {

    /** H2 on a developer's machine; a real MySQL in CI, where TEST_MYSQL is its "host:port". */
    @DynamicPropertySource
    static void database(DynamicPropertyRegistry properties) {
        String mysql = System.getenv("TEST_MYSQL");
        properties.add("spring.datasource.url", () -> mysql == null
                ? "jdbc:h2:mem:notice;MODE=MySQL;DATABASE_TO_LOWER=TRUE;CASE_INSENSITIVE_IDENTIFIERS=TRUE"
                : "jdbc:mysql://" + mysql + "/notice_test?createDatabaseIfNotExist=true&allowPublicKeyRetrieval=true&useSSL=false");
        properties.add("spring.datasource.username", () -> mysql == null ? "sa" : "root");
        properties.add("spring.datasource.password", () -> mysql == null ? "" : System.getenv("TEST_MYSQL_PASSWORD"));
    }

    private static final String CHROME = "Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/130.0 Safari/537.36";
    private static final String PHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0) AppleWebKit/605.1.15 Version/18.0 Safari/604.1";

    @Autowired
    private NotificationService service;
    @Autowired
    private UserRepository users;

    @Test
    void newDevicesAreReported_andMarkingReadClearsTheCount() {
        User u = new User();
        u.setEmail(UUID.randomUUID() + "@test.local");
        u.setPasswordHash("x");
        u.setName("An");
        long id = users.save(u).getId();
        long shared = service.feed(id).unread();

        service.signedIn(id, CHROME);
        service.signedIn(id, CHROME);
        assertEquals(shared, service.feed(id).unread()); // the first browser is only remembered

        service.signedIn(id, PHONE);
        assertEquals(shared + 1, service.feed(id).unread());
        assertEquals("Đăng nhập mới từ thiết bị Safari trên iOS", service.feed(id).items().get(0).message());

        service.markRead(id);
        assertEquals(0, service.feed(id).unread());
    }
}
