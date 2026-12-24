package vn.thithu9plus.question.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.thithu9plus.question.domain.Subject;

import java.util.List;
import java.util.Optional;

public interface SubjectRepository extends JpaRepository<Subject, Long> {

    List<Subject> findAllByOrderById();

    Optional<Subject> findByCode(String code);
}
