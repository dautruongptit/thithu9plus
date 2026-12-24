package vn.thithu9plus.question.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.thithu9plus.question.domain.Topic;

import java.util.List;
import java.util.Optional;

public interface TopicRepository extends JpaRepository<Topic, Long> {

    List<Topic> findAllByOrderById();

    List<Topic> findBySubjectIdOrderById(Long subjectId);

    Optional<Topic> findBySubjectIdAndCode(Long subjectId, String code);
}
