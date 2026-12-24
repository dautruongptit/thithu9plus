package vn.thithu9plus.exam.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.thithu9plus.exam.domain.SessionQuestion;

import java.util.List;

public interface SessionQuestionRepository extends JpaRepository<SessionQuestion, Long> {

    List<SessionQuestion> findBySessionIdOrderByPosition(Long sessionId);
}
