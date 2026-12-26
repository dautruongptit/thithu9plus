package vn.thithu9plus.auth.user;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;

import java.sql.DriverManager;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** V5 on a database that already has accounts, as the live one does. */
class MigrationTest {

    private static final String URL =
            "jdbc:h2:mem:migrate;MODE=MySQL;DATABASE_TO_LOWER=TRUE;CASE_INSENSITIVE_IDENTIFIERS=TRUE;DB_CLOSE_DELAY=-1";

    @Test
    void accountsMadeBeforeGetAUsernameAndStayActive() throws Exception {
        Flyway.configure().dataSource(URL, "sa", "").target("4").load().migrate();
        try (var connection = DriverManager.getConnection(URL, "sa", ""); var sql = connection.createStatement()) {
            sql.execute("INSERT INTO users (email, password_hash, name) VALUES ('a@test.local', 'x', 'A'), ('b@test.local', 'x', 'B')");
            Flyway.configure().dataSource(URL, "sa", "").load().migrate();
            var row = sql.executeQuery("SELECT id, username, status, username_changed_at FROM users ORDER BY id");
            int rows = 0;
            while (row.next()) {
                rows++;
                assertEquals("user" + row.getLong("id"), row.getString("username"));
                assertEquals("ACTIVE", row.getString("status"));
                assertTrue(row.getTimestamp("username_changed_at") == null);
            }
            assertEquals(2, rows);
        }
    }
}
