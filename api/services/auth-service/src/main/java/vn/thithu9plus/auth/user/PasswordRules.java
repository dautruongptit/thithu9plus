package vn.thithu9plus.auth.user;

import vn.thithu9plus.common.exception.BusinessException;

import java.nio.charset.StandardCharsets;

/**
 * What a new password must look like. Signing in does not check this, so passwords chosen before the rules still work.
 * BCrypt takes at most 72 bytes; an accented Vietnamese letter is up to 3 bytes.
 */
public final class PasswordRules {

    public static final int MIN_LENGTH = 8;
    public static final int ADMIN_MIN_LENGTH = 10;
    private static final int MAX_BYTES = 72;

    private PasswordRules() {
    }

    public static boolean tooLong(String password) {
        return password.getBytes(StandardCharsets.UTF_8).length > MAX_BYTES;
    }

    /** Why the password may not be chosen for an account of this role, or null when it may. */
    public static BusinessException problem(String password, Role role) {
        if (tooLong(password)) {
            return new BusinessException(400, "PASSWORD_TOO_LONG", "Mật khẩu quá dài, hãy chọn mật khẩu ngắn hơn");
        }
        if (!strong(password)) {
            return new BusinessException(400, "WEAK_PASSWORD",
                    "Mật khẩu cần ít nhất 8 ký tự, có chữ in hoa, chữ số, ký tự đặc biệt và không có dấu cách");
        }
        if (role == Role.ADMIN && password.length() < ADMIN_MIN_LENGTH) {
            return new BusinessException(400, "PASSWORD_TOO_SHORT",
                    "Mật khẩu của tài khoản quản trị cần ít nhất " + ADMIN_MIN_LENGTH + " ký tự");
        }
        return null;
    }

    public static void check(String password, Role role) {
        BusinessException problem = problem(password, role);
        if (problem != null) {
            throw problem;
        }
    }

    private static boolean strong(String password) {
        if (password.length() < MIN_LENGTH
                || password.codePoints().anyMatch(c -> Character.isWhitespace(c) || Character.isSpaceChar(c))) {
            return false;
        }
        return password.codePoints().anyMatch(Character::isUpperCase)
                && password.codePoints().anyMatch(Character::isDigit)
                && password.codePoints().anyMatch(PasswordRules::special);
    }

    /** Not a letter, a digit or an accent mark typed on its own. */
    private static boolean special(int c) {
        int type = Character.getType(c);
        return !Character.isLetterOrDigit(c) && type != Character.NON_SPACING_MARK
                && type != Character.COMBINING_SPACING_MARK && type != Character.ENCLOSING_MARK;
    }
}
