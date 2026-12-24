package vn.thithu9plus.exam.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.thithu9plus.exam.domain.UserAnswer;

import java.util.List;

public interface UserAnswerRepository extends JpaRepository<UserAnswer, Long> {

    List<UserAnswer> findBySessionId(Long sessionId);
}
