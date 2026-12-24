package vn.thithu9plus.support.report.repository;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;
import vn.thithu9plus.support.report.dto.ReportResponse;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Optional;

@Repository
public class ReportRepository {

    private final JdbcClient db;

    public ReportRepository(JdbcClient db) {
        this.db = db;
    }

    public long insert(Long questionId, Long userId, String reason, String detail, String imagePath) {
        KeyHolder keyHolder = new GeneratedKeyHolder();
        db.sql("INSERT INTO question_reports (question_id, user_id, reason, detail, image_path, status) "
                        + "VALUES (:qid, :uid, :reason, :detail, :image, 'OPEN')")
                .param("qid", questionId)
                .param("uid", userId)
                .param("reason", reason)
                .param("detail", detail)
                .param("image", imagePath)
                .update(keyHolder);
        Number key = keyHolder.getKey();
        if (key == null) {
            throw new IllegalStateException("No generated id for report");
        }
        return key.longValue();
    }

    public Optional<ReportResponse> findById(long id) {
        return db.sql("SELECT id, question_id, user_id, reason, detail, image_path, status, created_at "
                        + "FROM question_reports WHERE id = :id")
                .param("id", id)
                .query(this::map)
                .optional();
    }

    public List<ReportResponse> findAll() {
        return db.sql("SELECT id, question_id, user_id, reason, detail, image_path, status, created_at "
                        + "FROM question_reports ORDER BY id DESC")
                .query(this::map)
                .list();
    }

    public int updateStatus(long id, String status) {
        return db.sql("UPDATE question_reports SET status = :status WHERE id = :id")
                .param("status", status)
                .param("id", id)
                .update();
    }

    private ReportResponse map(ResultSet rs, int n) throws SQLException {
        Object userId = rs.getObject("user_id");
        return new ReportResponse(
                rs.getLong("id"),
                rs.getLong("question_id"),
                userId == null ? null : ((Number) userId).longValue(),
                rs.getString("reason"),
                rs.getString("detail"),
                rs.getString("image_path"),
                rs.getString("status"),
                rs.getTimestamp("created_at").toInstant());
    }
}
