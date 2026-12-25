package vn.thithu9plus.exam.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import vn.thithu9plus.exam.domain.ExamSession;

import java.time.Instant;
import java.util.List;

public interface ExamSessionRepository extends JpaRepository<ExamSession, Long> {

    List<ExamSession> findByUserIdOrderByIdDesc(Long userId);

    /** Handed-in papers with at least one answer, oldest first. */
    @Query("select s from ExamSession s where s.userId = :userId and s.status = 'SUBMITTED' "
            + "and s.answeredCount > 0 order by s.id")
    List<ExamSession> findCountedPapers(@Param("userId") long userId);

    @Query("select s.id from ExamSession s where s.status = 'SUBMITTED' and s.answeredCount is null order by s.id")
    List<Long> findUnmarkedIds();

    /** Grade exactly once: only transitions IN_PROGRESS -> SUBMITTED. Returns rows affected. */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update ExamSession s set s.status = 'SUBMITTED', s.score = :score, s.correctCount = :cc, "
            + "s.answeredCount = :answered, "
            + "s.submittedAt = :at where s.id = :id and s.status = 'IN_PROGRESS'")
    int markSubmitted(@Param("id") long id, @Param("score") double score,
                      @Param("cc") int correctCount,
                      @Param("answered") int answeredCount, @Param("at") Instant submittedAt);

    /** Close overdue in-progress sessions (whole-paper clock + grace). */
    @Modifying(clearAutomatically = true)
    @Query(value = "UPDATE exam_sessions SET status = 'EXPIRED' "
            + "WHERE status = 'IN_PROGRESS' AND duration_seconds > 0 "
            + "AND DATE_ADD(start_time, INTERVAL (duration_seconds + :grace) SECOND) < NOW()",
            nativeQuery = true)
    int expireOverdue(@Param("grace") int graceSeconds);
}
