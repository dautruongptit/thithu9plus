package vn.thithu9plus.exam.repository;

import org.springframework.data.domain.Limit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import vn.thithu9plus.exam.domain.SessionQuestion;

import java.time.Instant;
import java.util.List;

public interface SessionQuestionRepository extends JpaRepository<SessionQuestion, Long> {

    List<SessionQuestion> findBySessionIdOrderByPosition(Long sessionId);

    /** One question of a handed-in paper, without its text. */
    interface MarkedQuestion {
        Long getId();

        Long getQuestionId();

        Long getTopicId();

        Boolean getCorrect();

        Instant getSubmittedAt();
    }

    /** Every question of the student's handed-in papers, oldest first. Blank papers are left out. */
    @Query("select q.id as id, q.questionId as questionId, q.topicId as topicId, q.correct as correct, "
            + "s.submittedAt as submittedAt from SessionQuestion q join ExamSession s on s.id = q.sessionId "
            + "where s.userId = :userId and s.status = 'SUBMITTED' and s.answeredCount > 0 "
            + "and q.topicId is not null order by q.id")
    List<MarkedQuestion> findMarked(@Param("userId") long userId);

    /** Copies of a question in the student's handed-in papers, latest first. */
    @Query("select q from SessionQuestion q join ExamSession s on s.id = q.sessionId "
            + "where s.userId = :userId and s.status = 'SUBMITTED' and q.questionId = :questionId order by q.id desc")
    List<SessionQuestion> findSeen(@Param("userId") long userId, @Param("questionId") long questionId, Limit limit);
}
