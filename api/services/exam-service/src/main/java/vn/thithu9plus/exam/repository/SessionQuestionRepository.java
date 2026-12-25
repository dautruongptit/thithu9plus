package vn.thithu9plus.exam.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import vn.thithu9plus.exam.domain.SessionQuestion;

import java.util.List;

public interface SessionQuestionRepository extends JpaRepository<SessionQuestion, Long> {

    List<SessionQuestion> findBySessionIdOrderByPosition(Long sessionId);

    interface TopicTally {
        Long getTopicId();

        int getCorrect();

        int getTotal();
    }

    /** Every question of the student's handed-in papers (blank papers left out), counted per topic. */
    @Query("select q.topicId as topicId, sum(case when q.correct = true then 1 else 0 end) as correct, count(q) as total "
            + "from SessionQuestion q join ExamSession s on s.id = q.sessionId "
            + "where s.userId = :userId and s.status = 'SUBMITTED' and s.answeredCount > 0 and q.topicId is not null "
            + "group by q.topicId")
    List<TopicTally> tallyByTopic(@Param("userId") long userId);

    interface WrongQuestion {
        Long getSessionQuestionId();

        Long getTopicId();

        int getWrongCount();
    }

    /**
     * Questions whose latest exam answer is not correct and which were not answered correctly in
     * a review since. {@code sessionQuestionId} is the latest copy of the question.
     */
    @Query("select q.id as sessionQuestionId, q.topicId as topicId, "
            + "  (select count(o) from SessionQuestion o join ExamSession os on os.id = o.sessionId "
            + "   where os.userId = :userId and os.status = 'SUBMITTED' and os.answeredCount > 0 "
            + "   and o.questionId = q.questionId and o.correct = false) as wrongCount "
            + "from SessionQuestion q join ExamSession s on s.id = q.sessionId "
            + "where s.userId = :userId and s.status = 'SUBMITTED' and s.answeredCount > 0 "
            + "and q.correct = false and q.topicId is not null "
            + "and q.id = (select max(l.id) from SessionQuestion l join ExamSession ls on ls.id = l.sessionId "
            + "   where ls.userId = :userId and ls.status = 'SUBMITTED' and ls.answeredCount > 0 "
            + "   and l.questionId = q.questionId) "
            + "and not exists (select r.id from ReviewAnswer r where r.userId = :userId "
            + "   and r.questionId = q.questionId and r.correct = true and r.answeredAt >= s.submittedAt)")
    List<WrongQuestion> findToReview(@Param("userId") long userId);

    /** Copies of a question in the student's handed-in papers, latest first. */
    @Query("select q from SessionQuestion q join ExamSession s on s.id = q.sessionId "
            + "where s.userId = :userId and s.status = 'SUBMITTED' and q.questionId = :questionId order by q.id desc")
    List<SessionQuestion> findSeen(@Param("userId") long userId, @Param("questionId") long questionId);
}
