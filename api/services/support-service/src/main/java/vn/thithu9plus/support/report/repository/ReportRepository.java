package vn.thithu9plus.support.report.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import vn.thithu9plus.support.report.Report;

import java.util.List;

public interface ReportRepository extends JpaRepository<Report, Long> {

    List<Report> findAllByOrderByIdDesc();
}
