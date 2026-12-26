package vn.thithu9plus.question.seed;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;

import static org.junit.jupiter.api.Assertions.assertEquals;

/** The migrations use MySQL syntax, so they are tried where a MySQL exists: in CI (TEST_MYSQL = "host:port"). */
@EnabledIfEnvironmentVariable(named = "TEST_MYSQL", matches = ".+")
class MigrationTest {

    private static final String URL = "jdbc:mysql://" + System.getenv("TEST_MYSQL")
            + "/question_migration_test?createDatabaseIfNotExist=true&allowPublicKeyRetrieval=true&useSSL=false";

    private static Flyway flyway(String target) {
        return Flyway.configure()
                .dataSource(URL, "root", System.getenv("TEST_MYSQL_PASSWORD"))
                .cleanDisabled(false)
                .target(target)
                .load();
    }

    @Test
    void historySubjectIsAddedOnce() throws SQLException {
        flyway("latest").clean();
        flyway("latest").migrate();
        assertEquals(1, historySubjects());

        // A database that already has the subject, from an earlier seed, keeps the single row.
        flyway("latest").clean();
        flyway("3").migrate();
        run("INSERT INTO subjects (code, name) VALUES ('SU', 'Lịch sử')");
        flyway("latest").migrate();
        assertEquals(1, historySubjects());
    }

    private static void run(String sql) throws SQLException {
        try (Connection c = DriverManager.getConnection(URL, "root", System.getenv("TEST_MYSQL_PASSWORD"));
             Statement s = c.createStatement()) {
            s.executeUpdate(sql);
        }
    }

    private static int historySubjects() throws SQLException {
        try (Connection c = DriverManager.getConnection(URL, "root", System.getenv("TEST_MYSQL_PASSWORD"));
             Statement s = c.createStatement();
             ResultSet rows = s.executeQuery("SELECT COUNT(*) FROM subjects WHERE code = 'SU' AND name = 'Lịch sử'")) {
            rows.next();
            return rows.getInt(1);
        }
    }
}
