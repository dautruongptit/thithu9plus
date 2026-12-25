package vn.thithu9plus.auth.admin;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;

class CreateAdminCommandTest {

    @Test
    void checksEmailAndPassword() {
        assertNull(CreateAdminCommand.problem("a@b.vn", "mat-khau-10"));
        assertNotNull(CreateAdminCommand.problem("", "mat-khau-10"));
        assertNotNull(CreateAdminCommand.problem("a b@c.vn", "mat-khau-10"));
        assertNotNull(CreateAdminCommand.problem("a@b.vn", "short"));
        assertNotNull(CreateAdminCommand.problem("a@b.vn", "ậ".repeat(30)));
    }
}
