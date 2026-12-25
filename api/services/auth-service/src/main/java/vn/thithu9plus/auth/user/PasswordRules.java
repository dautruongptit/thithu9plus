package vn.thithu9plus.auth.user;

import vn.thithu9plus.common.exception.BusinessException;

import java.nio.charset.StandardCharsets;

/** BCrypt takes at most 72 bytes; an accented Vietnamese letter is up to 3 bytes. */
public final class PasswordRules {

    public static final int ADMIN_MIN_LENGTH = 10;
    private static final int MAX_BYTES = 72;

    private PasswordRules() {
    }

    public static boolean tooLong(String password) {
        return password.getBytes(StandardCharsets.UTF_8).length > MAX_BYTES;
    }

    public static void check(String password) {
        if (tooLong(password)) {
            throw new BusinessException(400, "PASSWORD_TOO_LONG", "Mật khẩu quá dài, hãy chọn mật khẩu ngắn hơn");
        }
    }
}
