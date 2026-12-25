package vn.thithu9plus.document.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;
import vn.thithu9plus.document.domain.Document;

import java.util.List;
import java.util.Optional;

/**
 * Spring Data JPA repository for {@link Document}. Replaces the former
 * JdbcClient-based repository; the API/DTOs/schema are unchanged.
 */
public interface DocumentRepository extends JpaRepository<Document, Long> {

    /**
     * List documents, optionally filtered by exact subject and/or a title keyword.
     * Pass {@code null} for an absent filter (service normalises blanks to null).
     */
    @Query("SELECT d FROM Document d "
            + "WHERE (:subject IS NULL OR d.subject = :subject) "
            + "AND (:keyword IS NULL OR d.title LIKE CONCAT('%', :keyword, '%')) "
            + "ORDER BY d.id DESC")
    List<Document> search(@Param("subject") String subject, @Param("keyword") String keyword);

    @Modifying
    @Query("UPDATE Document d SET d.downloads = d.downloads + 1 WHERE d.id = :id")
    void incrementDownloads(@Param("id") long id);

    Optional<Document> findFirstByFilePath(String filePath);

    /** Touches only the size, so a download counted at the same moment is not overwritten. */
    @Transactional
    @Modifying
    @Query("UPDATE Document d SET d.fileSize = :size WHERE d.id = :id")
    void updateFileSize(@Param("id") long id, @Param("size") long size);
}
