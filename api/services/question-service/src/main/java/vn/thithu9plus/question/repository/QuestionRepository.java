package vn.thithu9plus.question.repository;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import vn.thithu9plus.question.dto.OptionDto;
import vn.thithu9plus.question.dto.QuestionDto;
import vn.thithu9plus.question.dto.SubjectDto;
import vn.thithu9plus.question.dto.TopicDto;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Repository
public class QuestionRepository {

    private final JdbcClient db;

    public QuestionRepository(JdbcClient db) {
        this.db = db;
    }

    public List<SubjectDto> listSubjects() {
        return db.sql("SELECT id, code, name FROM subjects ORDER BY id")
                .query((rs, n) -> new SubjectDto(rs.getLong("id"), rs.getString("code"), rs.getString("name")))
                .list();
    }

    public List<TopicDto> listTopics(Long subjectId) {
        if (subjectId == null) {
            return db.sql("SELECT id, subject_id, code, name FROM topics ORDER BY id")
                    .query(this::mapTopic)
                    .list();
        }
        return db.sql("SELECT id, subject_id, code, name FROM topics WHERE subject_id = :sid ORDER BY id")
                .param("sid", subjectId)
                .query(this::mapTopic)
                .list();
    }

    public Optional<QuestionDto> findById(Long id) {
        List<QuestionRow> rows = db.sql("SELECT id, topic_id, content, difficulty, explanation FROM questions WHERE id = :id")
                .param("id", id)
                .query(this::mapQuestionRow)
                .list();
        if (rows.isEmpty()) {
            return Optional.empty();
        }
        Map<Long, List<OptionDto>> options = loadOptions(List.of(id));
        return Optional.of(toDto(rows.get(0), options));
    }

    public List<QuestionDto> findByIds(List<Long> ids) {
        if (ids == null || ids.isEmpty()) {
            return List.of();
        }
        List<QuestionRow> rows = db.sql("SELECT id, topic_id, content, difficulty, explanation FROM questions WHERE id IN (:ids)")
                .param("ids", ids)
                .query(this::mapQuestionRow)
                .list();
        Map<Long, List<OptionDto>> options = loadOptions(ids);
        return assemble(rows, options);
    }

    public List<QuestionDto> drawFromTopic(Long topicId, List<Integer> levels, int count) {
        StringBuilder sql = new StringBuilder(
                "SELECT id, topic_id, content, difficulty, explanation FROM questions WHERE topic_id = :topicId");
        boolean hasLevels = levels != null && !levels.isEmpty();
        if (hasLevels) {
            sql.append(" AND difficulty IN (:levels)");
        }
        sql.append(" ORDER BY RAND() LIMIT :count");

        JdbcClient.StatementSpec spec = db.sql(sql.toString())
                .param("topicId", topicId)
                .param("count", count);
        if (hasLevels) {
            spec = spec.param("levels", levels);
        }
        List<QuestionRow> rows = spec.query(this::mapQuestionRow).list();

        List<Long> ids = rows.stream().map(QuestionRow::id).toList();
        Map<Long, List<OptionDto>> options = loadOptions(ids);
        return assemble(rows, options);
    }

    // --- helpers ---

    private Map<Long, List<OptionDto>> loadOptions(List<Long> questionIds) {
        Map<Long, List<OptionDto>> byQuestion = new LinkedHashMap<>();
        if (questionIds == null || questionIds.isEmpty()) {
            return byQuestion;
        }
        db.sql("SELECT id, question_id, content, is_correct, position FROM question_options WHERE question_id IN (:ids) ORDER BY question_id, position")
                .param("ids", questionIds)
                .query((rs, n) -> {
                    long qid = rs.getLong("question_id");
                    byQuestion.computeIfAbsent(qid, k -> new ArrayList<>())
                            .add(new OptionDto(rs.getLong("id"), rs.getString("content"),
                                    rs.getBoolean("is_correct"), rs.getInt("position")));
                    return null;
                })
                .list();
        return byQuestion;
    }

    private List<QuestionDto> assemble(List<QuestionRow> rows, Map<Long, List<OptionDto>> options) {
        List<QuestionDto> result = new ArrayList<>(rows.size());
        for (QuestionRow r : rows) {
            result.add(toDto(r, options));
        }
        return result;
    }

    private QuestionDto toDto(QuestionRow r, Map<Long, List<OptionDto>> options) {
        return new QuestionDto(r.id(), r.topicId(), r.content(), r.difficulty(), r.explanation(),
                options.getOrDefault(r.id(), List.of()));
    }

    private TopicDto mapTopic(java.sql.ResultSet rs, int n) throws java.sql.SQLException {
        return new TopicDto(rs.getLong("id"), rs.getLong("subject_id"), rs.getString("code"), rs.getString("name"));
    }

    private QuestionRow mapQuestionRow(java.sql.ResultSet rs, int n) throws java.sql.SQLException {
        return new QuestionRow(rs.getLong("id"), rs.getLong("topic_id"), rs.getString("content"),
                rs.getInt("difficulty"), rs.getString("explanation"));
    }

    private record QuestionRow(Long id, Long topicId, String content, int difficulty, String explanation) {
    }
}
