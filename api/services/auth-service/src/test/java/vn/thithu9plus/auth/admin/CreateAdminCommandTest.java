package vn.thithu9plus.auth.admin;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;

class CreateAdminCommandTest {

    @Test
    void checksEmailAndPassword() {
        assertNull(CreateAdminCommand.problem("a@b.vn", "Mat-khau-10"));
        assertNotNull(CreateAdminCommand.problem("", "Mat-khau-10"));
        assertNotNull(CreateAdminCommand.problem("a b@c.vn", "Mat-khau-10"));
        assertNotNull(CreateAdminCommand.problem("a@b.vn", "Short-1"));
        assertNotNull(CreateAdminCommand.problem("a@b.vn", "mat-khau-10"));
        // strong enough for a student, too short for an administrator
        assertNotNull(CreateAdminCommand.problem("a@b.vn", "Abcde-1!"));
        assertNotNull(CreateAdminCommand.problem("a@b.vn", "Ậ1!" + "ậ".repeat(30)));
    }
}
