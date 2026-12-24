package vn.thithu9plus.document.repository;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;
import vn.thithu9plus.document.dto.DocumentResponse;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;
import java.util.Optional;

@Repository
public class DocumentRepository {

    private final JdbcClient db;

    public DocumentRepository(JdbcClient db) {
        this.db = db;
    }

    public record DocRow(Long id, String title, String subject, String topic, String description,
                         String filePath, long fileSize, String contentType, long downloads,
                         java.time.Instant createdAt) {
    }

    public long insert(String title, String subject, String topic, String description,
                       String filePath, long fileSize, String contentType, Long uploadedBy) {
        KeyHolder keyHolder = new GeneratedKeyHolder();
        db.sql("INSERT INTO documents (title, subject, topic, description, file_path, file_size, content_type, uploaded_by) "
                        + "VALUES (:title, :subject, :topic, :description, :path, :size, :ctype, :by)")
                .param("title", title)
                .param("subject", subject)
                .param("topic", topic)
                .param("description", description)
                .param("path", filePath)
                .param("size", fileSize)
                .param("ctype", contentType)
                .param("by", uploadedBy)
                .update(keyHolder);
        Number key = keyHolder.getKey();
        if (key == null) {
            throw new IllegalStateException("No generated id for document");
        }
        return key.longValue();
    }

    public Optional<DocRow> findRowById(long id) {
        return db.sql("SELECT id, title, subject, topic, description, file_path, file_size, content_type, downloads, created_at "
                        + "FROM documents WHERE id = :id")
                .param("id", id)
                .query(this::mapRow)
                .optional();
    }

    public List<DocumentResponse> list(String subject, String keyword) {
        StringBuilder sql = new StringBuilder(
                "SELECT id, title, subject, topic, description, file_size, content_type, downloads, created_at FROM documents WHERE 1 = 1");
        boolean hasSubject = subject != null && !subject.isBlank();
        boolean hasKeyword = keyword != null && !keyword.isBlank();
        if (hasSubject) {
            sql.append(" AND subject = :subject");
        }
        if (hasKeyword) {
            sql.append(" AND title LIKE :kw");
        }
        sql.append(" ORDER BY id DESC");

        JdbcClient.StatementSpec spec = db.sql(sql.toString());
        if (hasSubject) {
            spec = spec.param("subject", subject);
        }
        if (hasKeyword) {
            spec = spec.param("kw", "%" + keyword + "%");
        }
        return spec.query(this::mapResponse).list();
    }

    public void incrementDownloads(long id) {
        db.sql("UPDATE documents SET downloads = downloads + 1 WHERE id = :id").param("id", id).update();
    }

    public int delete(long id) {
        return db.sql("DELETE FROM documents WHERE id = :id").param("id", id).update();
    }

    private DocRow mapRow(ResultSet rs, int n) throws SQLException {
        return new DocRow(
                rs.getLong("id"), rs.getString("title"), rs.getString("subject"), rs.getString("topic"),
                rs.getString("description"), rs.getString("file_path"), rs.getLong("file_size"),
                rs.getString("content_type"), rs.getLong("downloads"), rs.getTimestamp("created_at").toInstant());
    }

    private DocumentResponse mapResponse(ResultSet rs, int n) throws SQLException {
        return new DocumentResponse(
                rs.getLong("id"), rs.getString("title"), rs.getString("subject"), rs.getString("topic"),
                rs.getString("description"), rs.getLong("file_size"), rs.getString("content_type"),
                rs.getLong("downloads"), rs.getTimestamp("created_at").toInstant());
    }
}
