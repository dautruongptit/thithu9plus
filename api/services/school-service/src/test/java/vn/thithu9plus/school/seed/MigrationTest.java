package vn.thithu9plus.school.seed;

import org.flywaydb.core.Flyway;
import org.flywaydb.core.api.configuration.FluentConfiguration;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;

import static org.junit.jupiter.api.Assertions.assertEquals;

/**
 * Checks the data V6 and R__admission_data load. On MySQL, where one is given (TEST_MYSQL = "host:port"), the whole chain runs.
 * H2 cannot read the MySQL-only statements of V1-V5, so there the tables they leave behind are made by hand.
 */
class MigrationTest {

    private static final String MYSQL = System.getenv("TEST_MYSQL");
    private static final String URL = MYSQL == null
            ? "jdbc:h2:mem:school;MODE=MySQL;DATABASE_TO_LOWER=TRUE;CASE_INSENSITIVE_IDENTIFIERS=TRUE;DB_CLOSE_DELAY=-1"
            : "jdbc:mysql://" + MYSQL + "/school_migration_test?createDatabaseIfNotExist=true&allowPublicKeyRetrieval=true&useSSL=false";
    private static final String USER = MYSQL == null ? "sa" : "root";
    private static final String PASSWORD = MYSQL == null ? "" : System.getenv("TEST_MYSQL_PASSWORD");

    private static FluentConfiguration flyway() {
        return Flyway.configure().dataSource(URL, USER, PASSWORD).cleanDisabled(false);
    }

    private static void startAtVersion5() throws SQLException {
        flyway().load().clean();
        if (MYSQL != null) {
            // Flyway runs a repeatable file even below a target, and R__ fills a table a later version creates:
            // the prefix no file has leaves it for migrateToLatest()
            flyway().target("5").repeatableSqlMigrationPrefix("none").load().migrate();
            return;
        }
        try (Connection c = DriverManager.getConnection(URL, USER, PASSWORD); Statement s = c.createStatement()) {
            s.execute("CREATE TABLE schools (id BIGINT AUTO_INCREMENT PRIMARY KEY, code VARCHAR(50) NOT NULL UNIQUE, "
                    + "name VARCHAR(255) NOT NULL, type VARCHAR(50), region VARCHAR(100), address VARCHAR(255), "
                    + "website VARCHAR(255), scores_json VARCHAR(1000), tuition VARCHAR(100), employment_rate INT, "
                    + "rating DECIMAL(3,1), review TEXT, description TEXT)");
            s.execute("CREATE TABLE school_majors (id BIGINT AUTO_INCREMENT PRIMARY KEY, school_id BIGINT NOT NULL, "
                    + "code VARCHAR(50) NOT NULL, name VARCHAR(255) NOT NULL, combos VARCHAR(255), "
                    + "method VARCHAR(50) NOT NULL DEFAULT 'THPT', score_2023 DECIMAL(4,2), score_2024 DECIMAL(5,2), "
                    + "score_2025 DECIMAL(5,2), score_2026 DECIMAL(4,2), floor_score DECIMAL(4,2), quota INT, "
                    + "position INT NOT NULL DEFAULT 0, UNIQUE (school_id, code, method), "
                    + "FOREIGN KEY (school_id) REFERENCES schools (id) ON DELETE CASCADE)");
            s.execute("CREATE TABLE retired_school_codes (code VARCHAR(50) PRIMARY KEY, "
                    + "retired_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)");
        }
    }

    private static void migrateToLatest() {
        flyway().baselineOnMigrate(true).baselineVersion("5").load().migrate();
    }

    @Test
    void loadsOnlyPublishedFigures() throws SQLException {
        startAtVersion5();
        migrateToLatest();

        try (Connection c = DriverManager.getConnection(URL, USER, PASSWORD); Statement s = c.createStatement()) {
            // the six of V6 keep their majors; every other school comes with its published figures
            assertEquals("6", one(s, "SELECT COUNT(DISTINCT school_id) FROM school_majors"));
            assertEquals("0", one(s, "SELECT COUNT(*) FROM schools sc WHERE NOT EXISTS (SELECT 1 FROM school_majors m "
                    + "WHERE m.school_id = sc.id) AND NOT EXISTS (SELECT 1 FROM admission_scores a WHERE a.school_id = sc.id)"));
            assertFigure(s, "DMS", "7220201", "THPT", 2025, "23.75");
            assertFigure(s, "DMS", "7220201", "VACT", 2025, "906.40");
            assertFigure(s, "NHB", "BANK02", "THPT", 2024, "22.85");
            assertEquals("404", one(s, "SELECT COUNT(*) FROM school_majors"));
            assertEquals("Đại học Bách khoa Hà Nội (HUST)", one(s, "SELECT name FROM schools WHERE code = 'BKA'"));
            assertEquals("0", one(s, "SELECT COUNT(*) FROM schools WHERE tuition IS NOT NULL OR rating IS NOT NULL "
                    + "OR review IS NOT NULL OR employment_rate IS NOT NULL"));
            assertScore(s, "BKA", "IT1", "THPT", "score_2026", "29.27");
            assertScore(s, "BKA", "IT1", "TSA", "score_2024", "83.82");
            assertScore(s, "QHI", "CN1", "THPT", "score_2025", "28.19");
            assertScore(s, "QSB", "106", "TONGHOP", "score_2026", "85.45");
            assertScore(s, "DDK", "7480201", "THPT", "score_2026", "23.00");
            assertScore(s, "KHA", "7340122", "THPT", "score_2025", "28.83");
            assertEquals("Đại học Kinh tế Quốc dân (NEU)", one(s, "SELECT name FROM schools WHERE code = 'KHA'"));
            assertScore(s, "NTH", "NTHCN18", "THPT40", "score_2026", "34.66");
        }
    }

    /** A server that was seeded has sample majors and figures; V6 takes them away. */
    @Test
    void replacesTheSampleRows() throws SQLException {
        startAtVersion5();
        try (Connection c = DriverManager.getConnection(URL, USER, PASSWORD); Statement s = c.createStatement()) {
            s.execute("INSERT INTO retired_school_codes (code) VALUES ('DMS')");
            s.execute("INSERT INTO schools (code, name, tuition, rating) VALUES ('BKA', 'Mẫu', '24 - 30 triệu/năm', 4.5)");
            s.execute("INSERT INTO school_majors (school_id, code, name, method, score_2025) "
                    + "SELECT id, 'KHMT', 'Ngành mẫu', 'THPT', 26.8 FROM schools WHERE code = 'BKA'");
        }

        migrateToLatest();

        try (Connection c = DriverManager.getConnection(URL, USER, PASSWORD); Statement s = c.createStatement()) {
            assertEquals("0", one(s, "SELECT COUNT(*) FROM school_majors WHERE code = 'KHMT'"));
            assertEquals("404", one(s, "SELECT COUNT(*) FROM school_majors"));
            assertEquals("0", one(s, "SELECT COUNT(*) FROM schools WHERE tuition IS NOT NULL OR rating IS NOT NULL"));
            assertEquals("Đại học Bách khoa Hà Nội (HUST)", one(s, "SELECT name FROM schools WHERE code = 'BKA'"));
            // a school an admin deleted does not come back
            assertEquals("0", one(s, "SELECT COUNT(*) FROM schools WHERE code = 'DMS'"));
        }
    }

    private static void assertFigure(Statement s, String school, String major, String method, int year, String expected)
            throws SQLException {
        String found = one(s, "SELECT a.score FROM admission_scores a JOIN schools sc ON sc.id = a.school_id "
                + "WHERE sc.code = '" + school + "' AND a.major_code = '" + major + "' AND a.method = '" + method
                + "' AND a.admission_year = " + year + " AND a.audience = ''");
        assertEquals(0, new BigDecimal(expected).compareTo(new BigDecimal(found)), school + " " + major + " " + found);
    }

    private static void assertScore(Statement s, String school, String major, String method, String column, String expected)
            throws SQLException {
        String found = one(s, "SELECT m." + column + " FROM school_majors m JOIN schools sc ON sc.id = m.school_id "
                + "WHERE sc.code = '" + school + "' AND m.code = '" + major + "' AND m.method = '" + method + "'");
        assertEquals(0, new BigDecimal(expected).compareTo(new BigDecimal(found)), school + " " + major + " " + found);
    }

    private static String one(Statement s, String sql) throws SQLException {
        try (ResultSet r = s.executeQuery(sql)) {
            r.next();
            return r.getString(1);
        }
    }
}
