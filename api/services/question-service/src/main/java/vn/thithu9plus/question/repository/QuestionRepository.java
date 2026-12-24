package vn.thithu9plus.question.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import vn.thithu9plus.question.domain.Question;

import java.util.List;

public interface QuestionRepository extends JpaRepository<Question, Long> {

    List<Question> findByIdIn(List<Long> ids);

    /** Random draw within a topic, any difficulty. */
    @Query(value = "SELECT * FROM questions WHERE topic_id = :topicId ORDER BY RAND() LIMIT :count",
            nativeQuery = true)
    List<Question> drawAny(@Param("topicId") Long topicId, @Param("count") int count);

    /** Random draw within a topic, restricted to the given difficulty levels. */
    @Query(value = "SELECT * FROM questions WHERE topic_id = :topicId AND difficulty IN (:levels) "
            + "ORDER BY RAND() LIMIT :count", nativeQuery = true)
    List<Question> drawByLevels(@Param("topicId") Long topicId,
                                @Param("levels") List<Integer> levels,
                                @Param("count") int count);

    /** Random draw across a whole subject (all its topics), any difficulty. */
    @Query(value = "SELECT q.* FROM questions q JOIN topics t ON q.topic_id = t.id "
            + "WHERE t.subject_id = :subjectId ORDER BY RAND() LIMIT :count", nativeQuery = true)
    List<Question> drawBySubject(@Param("subjectId") Long subjectId, @Param("count") int count);

    /** Random draw across a whole subject, restricted to the given difficulty levels. */
    @Query(value = "SELECT q.* FROM questions q JOIN topics t ON q.topic_id = t.id "
            + "WHERE t.subject_id = :subjectId AND q.difficulty IN (:levels) "
            + "ORDER BY RAND() LIMIT :count", nativeQuery = true)
    List<Question> drawBySubjectAndLevels(@Param("subjectId") Long subjectId,
                                          @Param("levels") List<Integer> levels,
                                          @Param("count") int count);

    /** Random draw of one question type across a whole subject (one part of the exam). */
    @Query(value = "SELECT q.* FROM questions q JOIN topics t ON q.topic_id = t.id "
            + "WHERE t.subject_id = :subjectId AND q.type = :type ORDER BY RAND() LIMIT :count", nativeQuery = true)
    List<Question> drawBySubjectAndType(@Param("subjectId") Long subjectId,
                                        @Param("type") String type,
                                        @Param("count") int count);

    /** Existing question contents in a topic (used by the seeder for idempotency). */
    @Query("select q.content from Question q where q.topicId = :topicId")
    List<String> findContentsByTopicId(@Param("topicId") Long topicId);
}
