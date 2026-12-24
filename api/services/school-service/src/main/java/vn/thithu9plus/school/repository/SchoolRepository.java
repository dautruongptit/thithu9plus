package vn.thithu9plus.school.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import vn.thithu9plus.school.domain.School;

import java.util.List;
import java.util.Optional;

/**
 * Spring Data JPA repository for {@link School}. Replaces the former
 * JdbcClient-based repository; the API/DTOs/schema are unchanged.
 */
public interface SchoolRepository extends JpaRepository<School, Long> {

    /** Fetch the given schools, ordered by id (used by compare). */
    List<School> findByIdInOrderById(List<Long> ids);

    /** Find a school by its unique code (used by the detail page and the seeder). */
    Optional<School> findByCode(String code);

    /**
     * List schools, optionally filtered by exact region and/or a name/code keyword.
     * Pass {@code null} for an absent filter (service normalises blanks to null).
     */
    @Query("SELECT s FROM School s "
            + "WHERE (:region IS NULL OR s.region = :region) "
            + "AND (:keyword IS NULL OR s.name LIKE CONCAT('%', :keyword, '%') OR s.code LIKE CONCAT('%', :keyword, '%')) "
            + "ORDER BY s.name")
    List<School> search(@Param("region") String region, @Param("keyword") String keyword);
}
