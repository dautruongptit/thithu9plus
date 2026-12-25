package vn.thithu9plus.exam.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.transaction.annotation.Transactional;
import vn.thithu9plus.exam.domain.ReviewAnswer;

import java.time.Instant;
import java.util.List;

public interface ReviewAnswerRepository extends JpaRepository<ReviewAnswer, Long> {

    List<ReviewAnswer> findByUserIdAndCorrectTrue(Long userId);

    /** Returns rows affected: 0 when the student has not reviewed this question yet. */
    @Transactional
    @Modifying
    @Query("update ReviewAnswer r set r.correct = :correct, r.answeredAt = :at "
            + "where r.userId = :userId and r.questionId = :questionId")
    int update(long userId, long questionId, boolean correct, Instant at);
}
