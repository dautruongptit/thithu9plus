package vn.thithu9plus.auth.user;

import vn.thithu9plus.common.exception.BusinessException;

import java.security.SecureRandom;
import java.util.Locale;
import java.util.function.Predicate;
import java.util.regex.Pattern;

/** A sign-in name never contains "@", so it cannot be mistaken for an email address. */
public final class UsernameRules {

    private static final Pattern VALID = Pattern.compile("[a-z0-9._]{3,30}");
    /** "user" and digits: the names the service hands out. */
    private static final Pattern SYSTEM = Pattern.compile("user[0-9]+");
    private static final SecureRandom RANDOM = new SecureRandom();

    private UsernameRules() {
    }

    /** The form names are stored and looked up in. */
    public static String normalize(String raw) {
        return raw.strip().toLowerCase(Locale.ROOT);
    }

    /** A name its owner may choose, normalized; a 400 when it breaks the rules. */
    public static String check(String raw) {
        String username = normalize(raw);
        if (!VALID.matcher(username).matches()) {
            throw new BusinessException(400, "INVALID_USERNAME",
                    "Tên đăng nhập gồm 3–30 ký tự: chữ không dấu, số, dấu chấm hoặc gạch dưới");
        }
        if (SYSTEM.matcher(username).matches()) {
            throw new BusinessException(400, "INVALID_USERNAME",
                    "Tên dạng \"user\" kèm số dành cho hệ thống, hãy chọn tên khác");
        }
        return username;
    }

    /** "user" and eight random digits that nobody has yet. */
    public static String generate(Predicate<String> taken) {
        String username;
        do {
            username = "user%08d".formatted(RANDOM.nextInt(100_000_000));
        } while (taken.test(username));
        return username;
    }
}
