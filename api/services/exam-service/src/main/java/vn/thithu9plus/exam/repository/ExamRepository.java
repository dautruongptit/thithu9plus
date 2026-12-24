package vn.thithu9plus.exam.repository;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Optional;

@Repository
public class ExamRepository {

    private final JdbcClient db;

    public ExamRepository(JdbcClient db) {
        this.db = db;
    }

    // --- row views ---

    public record SessionRow(Long id, long userId, int totalQuestions, int durationSeconds,
                             Instant startTime, String status, Double score, Integer correctCount,
                             Instant submittedAt) {
    }

    public record StoredQuestion(Long questionId, Long topicId, int difficulty, String content,
                                 String explanation, String optionsJson, int position) {
    }

    public record StoredAnswer(Long questionId, String selectedJson) {
    }

    // --- writes ---

    public long insertSession(long userId, String configJson, int totalQuestions, int durationSeconds, Instant startTime) {
        KeyHolder keyHolder = new GeneratedKeyHolder();
        db.sql("INSERT INTO exam_sessions (user_id, config_json, total_questions, duration_seconds, start_time, status) "
                        + "VALUES (:userId, :config, :total, :duration, :startTime, 'IN_PROGRESS')")
                .param("userId", userId)
                .param("config", configJson)
                .param("total", totalQuestions)
                .param("duration", durationSeconds)
                .param("startTime", Timestamp.from(startTime))
                .update(keyHolder);
        Number key = keyHolder.getKey();
        if (key == null) {
            throw new IllegalStateException("No generated id for exam session");
        }
        return key.longValue();
    }

    public void insertSessionQuestion(long sessionId, Long questionId, Long topicId, int difficulty,
                                      String content, String explanation, String optionsJson, int position) {
        db.sql("INSERT INTO session_questions (session_id, question_id, topic_id, difficulty, content, explanation, options_json, position) "
                        + "VALUES (:sid, :qid, :topic, :difficulty, :content, :explanation, :options, :position)")
                .param("sid", sessionId)
                .param("qid", questionId)
                .param("topic", topicId)
                .param("difficulty", difficulty)
                .param("content", content)
                .param("explanation", explanation)
                .param("options", optionsJson)
                .param("position", position)
                .update();
    }

    public void insertAnswer(long sessionId, Long questionId, String selectedJson) {
        db.sql("INSERT INTO user_answers (session_id, question_id, selected_json) VALUES (:sid, :qid, :selected)")
                .param("sid", sessionId)
                .param("qid", questionId)
                .param("selected", selectedJson)
                .update();
    }

    /** Conditional update used to grade exactly once; returns rows affected (0 = already finalized). */
    public int markSubmitted(long sessionId, double score, int correctCount, Instant submittedAt) {
        return db.sql("UPDATE exam_sessions SET status = 'SUBMITTED', score = :score, correct_count = :cc, submitted_at = :at "
                        + "WHERE id = :id AND status = 'IN_PROGRESS'")
                .param("score", score)
                .param("cc", correctCount)
                .param("at", Timestamp.from(submittedAt))
                .param("id", sessionId)
                .update();
    }

    public int expireOverdue(int graceSeconds) {
        return db.sql("UPDATE exam_sessions SET status = 'EXPIRED' "
                        + "WHERE status = 'IN_PROGRESS' AND duration_seconds > 0 "
                        + "AND DATE_ADD(start_time, INTERVAL (duration_seconds + :grace) SECOND) < NOW()")
                .param("grace", graceSeconds)
                .update();
    }

    // --- reads ---

    public Optional<SessionRow> findSession(long id) {
        return db.sql("SELECT id, user_id, total_questions, duration_seconds, start_time, status, score, correct_count, submitted_at "
                        + "FROM exam_sessions WHERE id = :id")
                .param("id", id)
                .query(this::mapSession)
                .optional();
    }

    public List<StoredQuestion> findQuestions(long sessionId) {
        return db.sql("SELECT question_id, topic_id, difficulty, content, explanation, options_json, position "
                        + "FROM session_questions WHERE session_id = :sid ORDER BY position")
                .param("sid", sessionId)
                .query((rs, n) -> new StoredQuestion(
                        rs.getLong("question_id"), rs.getLong("topic_id"), rs.getInt("difficulty"),
                        rs.getString("content"), rs.getString("explanation"), rs.getString("options_json"),
                        rs.getInt("position")))
                .list();
    }

    public List<StoredAnswer> findAnswers(long sessionId) {
        return db.sql("SELECT question_id, selected_json FROM user_answers WHERE session_id = :sid")
                .param("sid", sessionId)
                .query((rs, n) -> new StoredAnswer(rs.getLong("question_id"), rs.getString("selected_json")))
                .list();
    }

    public List<SessionRow> history(long userId) {
        return db.sql("SELECT id, user_id, total_questions, duration_seconds, start_time, status, score, correct_count, submitted_at "
                        + "FROM exam_sessions WHERE user_id = :uid ORDER BY id DESC")
                .param("uid", userId)
                .query(this::mapSession)
                .list();
    }

    private SessionRow mapSession(ResultSet rs, int n) throws SQLException {
        Timestamp submitted = rs.getTimestamp("submitted_at");
        Object score = rs.getObject("score");
        Object correct = rs.getObject("correct_count");
        return new SessionRow(
                rs.getLong("id"),
                rs.getLong("user_id"),
                rs.getInt("total_questions"),
                rs.getInt("duration_seconds"),
                rs.getTimestamp("start_time").toInstant(),
                rs.getString("status"),
                score == null ? null : ((Number) score).doubleValue(),
                correct == null ? null : ((Number) correct).intValue(),
                submitted == null ? null : submitted.toInstant());
    }
}
