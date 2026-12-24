package vn.thithu9plus.question.seed;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Idempotent upsert of one seed subject into {@code question_db}.
 *
 * <p>Natural keys avoid duplicates on re-run without touching the schema:
 * <ul>
 *   <li>{@code subjects.code} is UNIQUE &rarr; INSERT &hellip; ON DUPLICATE KEY UPDATE.</li>
 *   <li>{@code topics (subject_id, code)} is UNIQUE &rarr; same.</li>
 *   <li>{@code questions} have no natural key in the schema, so an existing question is
 *       recognised by its trimmed {@code content} within the topic; already-present
 *       content is skipped (its options too).</li>
 * </ul>
 *
 * <p>Each subject is loaded in its own transaction, so a failure in one file does not
 * roll back subjects that already loaded cleanly.
 */
@Service
public class SeedLoader {

    private static final Logger log = LoggerFactory.getLogger(SeedLoader.class);

    private final JdbcClient db;

    public SeedLoader(JdbcClient db) {
        this.db = db;
    }

    /** Result counts for one subject load. */
    public record Stats(int topics, int questionsInserted, int questionsSkipped, int optionsInserted) {
    }

    @Transactional
    public Stats loadSubject(SeedData.Subject subject) {
        long subjectId = upsertSubject(subject.code(), subject.name());
        int topics = 0;
        int inserted = 0;
        int skipped = 0;
        int options = 0;

        List<SeedData.Topic> topicList = subject.topics() == null ? List.of() : subject.topics();
        for (SeedData.Topic topic : topicList) {
            long topicId = upsertTopic(subjectId, topic.code(), topic.name());
            topics++;

            Set<String> existing = new HashSet<>(db
                    .sql("SELECT content FROM questions WHERE topic_id = :t")
                    .param("t", topicId)
                    .query(String.class)
                    .list());
            // normalise existing content for comparison
            Set<String> seen = new HashSet<>();
            for (String c : existing) {
                if (c != null) {
                    seen.add(c.trim());
                }
            }

            List<SeedData.Question> questions = topic.questions() == null ? List.of() : topic.questions();
            for (SeedData.Question q : questions) {
                String content = q.content() == null ? "" : q.content().trim();
                if (content.isEmpty()) {
                    log.warn("Skipping empty question in subject={} topic={}", subject.code(), topic.code());
                    continue;
                }
                if (!seen.add(content)) {
                    skipped++;
                    continue; // already in DB or duplicated within this file
                }
                long questionId = insertQuestion(topicId, content, clampDifficulty(q.difficulty()), q.explanation());
                inserted++;

                List<SeedData.Option> opts = q.options() == null ? List.of() : q.options();
                for (SeedData.Option o : opts) {
                    insertOption(questionId, o.content(), o.correct(), o.position());
                    options++;
                }
            }
        }

        Stats stats = new Stats(topics, inserted, skipped, options);
        log.info("Seeded subject '{}' ({}): topics={}, questions +{} (skipped {}), options +{}",
                subject.name(), subject.code(), topics, inserted, skipped, options);
        return stats;
    }

    private long upsertSubject(String code, String name) {
        db.sql("INSERT INTO subjects (code, name) VALUES (:code, :name) "
                        + "ON DUPLICATE KEY UPDATE name = VALUES(name)")
                .param("code", code)
                .param("name", name)
                .update();
        return db.sql("SELECT id FROM subjects WHERE code = :code")
                .param("code", code)
                .query(Long.class)
                .single();
    }

    private long upsertTopic(long subjectId, String code, String name) {
        db.sql("INSERT INTO topics (subject_id, code, name) VALUES (:sid, :code, :name) "
                        + "ON DUPLICATE KEY UPDATE name = VALUES(name)")
                .param("sid", subjectId)
                .param("code", code)
                .param("name", name)
                .update();
        return db.sql("SELECT id FROM topics WHERE subject_id = :sid AND code = :code")
                .param("sid", subjectId)
                .param("code", code)
                .query(Long.class)
                .single();
    }

    private long insertQuestion(long topicId, String content, int difficulty, String explanation) {
        KeyHolder keyHolder = new GeneratedKeyHolder();
        db.sql("INSERT INTO questions (topic_id, content, difficulty, explanation) "
                        + "VALUES (:topicId, :content, :difficulty, :explanation)")
                .param("topicId", topicId)
                .param("content", content)
                .param("difficulty", difficulty)
                .param("explanation", explanation)
                .update(keyHolder);
        Number key = keyHolder.getKey();
        if (key == null) {
            throw new IllegalStateException("No generated id returned for inserted question");
        }
        return key.longValue();
    }

    private void insertOption(long questionId, String content, boolean correct, int position) {
        db.sql("INSERT INTO question_options (question_id, content, is_correct, position) "
                        + "VALUES (:qid, :content, :correct, :position)")
                .param("qid", questionId)
                .param("content", content)
                .param("correct", correct)
                .param("position", position)
                .update();
    }

    private static int clampDifficulty(int difficulty) {
        if (difficulty < 1) {
            return 1;
        }
        return Math.min(difficulty, 10);
    }
}
