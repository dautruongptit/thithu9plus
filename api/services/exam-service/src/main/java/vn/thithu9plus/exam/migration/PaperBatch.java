package vn.thithu9plus.exam.migration;

import com.fasterxml.jackson.core.type.TypeReference;
import org.springframework.core.io.ClassPathResource;
import vn.thithu9plus.common.util.Json;
import vn.thithu9plus.exam.domain.ExamPaper;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.SQLException;
import java.util.List;

/**
 * A file of exam papers, written into the database by a migration.
 *
 * <p>To add or correct papers, put them in a new file under {@code data/papers/} and add the next
 * {@code V<n>__...} migration class that loads it. A file that has been released is never edited:
 * its migration does not run again.
 */
public final class PaperBatch {

    public record Paper(long id, String title, String subjectCode, int year, String type, String level, String source,
                        int attempts, int minutes, List<ExamPaper.Question> questions) {
    }

    /** Adds a paper or corrects the one already there; how often it was attempted stays. */
    private static final String UPSERT = """
            INSERT INTO exam_papers (id, title, subject_code, exam_year, type, level, source, attempts,
                                     minutes, question_count, questions_json)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE title = VALUES(title), subject_code = VALUES(subject_code),
                exam_year = VALUES(exam_year), type = VALUES(type), level = VALUES(level),
                source = VALUES(source), minutes = VALUES(minutes),
                question_count = VALUES(question_count), questions_json = VALUES(questions_json)
            """;

    private PaperBatch() {
    }

    public static List<Paper> read(String file) throws IOException {
        try (InputStream in = new ClassPathResource(file).getInputStream()) {
            return Json.mapper().readValue(in, new TypeReference<List<Paper>>() {
            });
        }
    }

    public static void load(Connection connection, String file) throws IOException, SQLException {
        // H2 (tests) takes JSON as bytes; given a string it would store a quoted string instead.
        boolean h2 = "H2".equals(connection.getMetaData().getDatabaseProductName());
        try (PreparedStatement insert = connection.prepareStatement(UPSERT)) {
            for (Paper p : read(file)) {
                insert.setLong(1, p.id());
                insert.setString(2, p.title());
                insert.setString(3, p.subjectCode());
                insert.setInt(4, p.year());
                insert.setString(5, p.type());
                insert.setString(6, p.level());
                insert.setString(7, p.source());
                insert.setInt(8, p.attempts());
                insert.setInt(9, p.minutes());
                insert.setInt(10, p.questions().size());
                String questions = Json.mapper().writeValueAsString(p.questions());
                if (h2) {
                    insert.setBytes(11, questions.getBytes(StandardCharsets.UTF_8));
                } else {
                    insert.setString(11, questions);
                }
                insert.executeUpdate();
            }
        }
    }
}
