package vn.thithu9plus.school.seed;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.SQLException;

import static org.junit.jupiter.api.Assertions.assertTrue;

/** The migrations use MySQL syntax, so they are tried where a MySQL exists: in CI (TEST_MYSQL = "host:port"). */
@EnabledIfEnvironmentVariable(named = "TEST_MYSQL", matches = ".+")
class MigrationTest {

    private static final String URL = "jdbc:mysql://" + System.getenv("TEST_MYSQL")
            + "/school_migration_test?createDatabaseIfNotExist=true&allowPublicKeyRetrieval=true&useSSL=false";

    @Test
    void allMigrationsApplyToAnEmptyDatabase() throws SQLException {
        Flyway flyway = Flyway.configure()
                .dataSource(URL, "root", System.getenv("TEST_MYSQL_PASSWORD"))
                .cleanDisabled(false)
                .load();
        flyway.clean();
        flyway.migrate();

        try (Connection c = DriverManager.getConnection(URL, "root", System.getenv("TEST_MYSQL_PASSWORD"));
             ResultSet columns = c.getMetaData().getColumns("school_migration_test", null, "school_majors", "score_2026")) {
            assertTrue(columns.next());
        }
    }
}
