package vn.thithu9plus.document.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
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
     * Documents matching every filter that is given; {@code null} means no filter
     * (the service turns blanks into null). The pageable carries the order.
     */
    @Query("SELECT d FROM Document d "
            + "WHERE (:subject IS NULL OR d.subject = :subject) "
            + "AND (:keyword IS NULL OR d.title LIKE CONCAT('%', :keyword, '%')) "
            + "AND (:grade IS NULL OR d.grade = :grade) "
            + "AND (:type IS NULL OR d.type = :type)")
    Page<Document> search(@Param("subject") String subject, @Param("keyword") String keyword,
                          @Param("grade") Integer grade, @Param("type") String type, Pageable pageable);

    /** Same subject, the same grade first, then the most downloaded. */
    @Query("SELECT d FROM Document d WHERE d.subject = :subject AND d.id <> :id "
            + "ORDER BY CASE WHEN d.grade = :grade THEN 0 ELSE 1 END, d.downloads DESC, d.id DESC")
    List<Document> related(@Param("id") long id, @Param("subject") String subject,
                           @Param("grade") Integer grade, Pageable pageable);

    @Modifying
    @Query("UPDATE Document d SET d.views = d.views + 1 WHERE d.id = :id")
    void incrementViews(@Param("id") long id);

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
