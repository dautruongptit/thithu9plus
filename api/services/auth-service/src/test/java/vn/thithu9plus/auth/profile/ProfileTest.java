package vn.thithu9plus.auth.profile;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import vn.thithu9plus.auth.user.User;
import vn.thithu9plus.auth.user.UserRepository;
import vn.thithu9plus.common.exception.BusinessException;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;

/** Profile details with the real migrations. */
@SpringBootTest
class ProfileTest {

    /** H2 on a developer's machine; a real MySQL in CI, where TEST_MYSQL is its "host:port". */
    @DynamicPropertySource
    static void database(DynamicPropertyRegistry properties) {
        String mysql = System.getenv("TEST_MYSQL");
        properties.add("spring.datasource.url", () -> mysql == null
                ? "jdbc:h2:mem:profile;MODE=MySQL;DATABASE_TO_LOWER=TRUE;CASE_INSENSITIVE_IDENTIFIERS=TRUE"
                : "jdbc:mysql://" + mysql + "/profile_test?createDatabaseIfNotExist=true&allowPublicKeyRetrieval=true&useSSL=false");
        properties.add("spring.datasource.username", () -> mysql == null ? "sa" : "root");
        properties.add("spring.datasource.password", () -> mysql == null ? "" : System.getenv("TEST_MYSQL_PASSWORD"));
    }

    @Autowired
    private UserProfileRepository profiles;
    @Autowired
    private UserRepository users;
    @Autowired
    private UserAvatarRepository avatars;

    @Test
    void detailsAreEmptyUntilSaved_andBlanksClearThem() {
        User u = new User();
        u.setEmail(UUID.randomUUID() + "@test.local");
        u.setPasswordHash("x");
        u.setName("An");
        long id = users.save(u).getId();
        assertEquals("vi", profiles.findById(id).map(UserProfile::getLanguage).orElse("vi"));

        UserProfile p = new UserProfile(id);
        p.update(new ProfileDto("0912 345 678", "15/08", 2009, "vi", "Em học lớp 12", "an.nguyen", "an_ng", "", null, "FRIENDS"));
        profiles.save(p);
        assertEquals("15/08", profiles.findById(id).orElseThrow().getBirthDay());
        assertEquals("Em học lớp 12", profiles.findById(id).orElseThrow().getBio());
        assertEquals("an.nguyen", profiles.findById(id).orElseThrow().getFacebook());
        assertNull(profiles.findById(id).orElseThrow().getTiktok());
        assertEquals("FRIENDS", profiles.findById(id).orElseThrow().getVisibility());

        p.update(new ProfileDto(" ", "", null, null, "  ", null, null, null, null, null));
        profiles.save(p);
        assertNull(profiles.findById(id).orElseThrow().getPhone());
        assertNull(profiles.findById(id).orElseThrow().getBirthDay());
        assertEquals("PRIVATE", profiles.findById(id).orElseThrow().getVisibility());

        String picture = AvatarImage.check("data:image/jpeg;base64,/9j/4AAQ");
        avatars.save(new UserAvatar(id, picture));
        assertEquals(picture, avatars.findById(id).orElseThrow().getImage());
        // another kind of file under a picture's name, a script address and nonsense are all refused
        for (String bad : new String[] {"data:image/png;base64,/9j/4AAQ", "data:text/html;base64,PGI+", "javascript:alert(1)", "data:image/jpeg;base64,***", null}) {
            assertThrows(BusinessException.class, () -> AvatarImage.check(bad));
        }
    }
}
