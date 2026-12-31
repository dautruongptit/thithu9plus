package vn.thithu9plus.school.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.thithu9plus.school.domain.AdmissionScore;

import java.util.List;

/** The published figures, in the order the data migration wrote them. */
public interface AdmissionScoreRepository extends JpaRepository<AdmissionScore, Long> {

    List<AdmissionScore> findBySchoolIdOrderById(Long schoolId);
}
