package vn.thithu9plus.exam.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import vn.thithu9plus.exam.domain.ExamPaper;
import vn.thithu9plus.exam.dto.PaperSummary;

import java.util.List;

public interface ExamPaperRepository extends JpaRepository<ExamPaper, Long> {

    @Query("select new vn.thithu9plus.exam.dto.PaperSummary(p.id, p.title, p.subjectCode, p.year, p.type, p.level, "
            + "p.source, p.attempts, p.minutes, p.questionCount) from ExamPaper p order by p.id")
    List<PaperSummary> summaries();
}
