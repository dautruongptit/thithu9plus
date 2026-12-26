package vn.thithu9plus.support.community;

import java.time.Instant;
import java.util.Locale;

/** A member as auth-service describes them. */
public record Member(long id, String name, String role, String status, Instant joinedAt, boolean hasAvatar) {

    /** What other members see: never the account status. */
    public record Author(long id, String name, String role, boolean hasAvatar) {
    }

    public boolean active() {
        return "ACTIVE".equals(status);
    }

    public boolean admin() {
        return "ADMIN".equals(role);
    }

    /** Teachers and administrators may mark an answer as checked. */
    public boolean mayVerify() {
        return admin() || "TEACHER".equals(role);
    }

    public Author toAuthor() {
        String shown = admin() ? "admin" : "TEACHER".equals(role) ? "teacher" : "student";
        return new Author(id, name, shown.toLowerCase(Locale.ROOT), hasAvatar);
    }

    /** For an account that is gone, or while auth-service does not answer. */
    static Author unknown(long id) {
        return new Author(id, "Thành viên", "student", false);
    }
}
