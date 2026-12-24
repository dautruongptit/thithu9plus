package vn.thithu9plus.support.report.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.thithu9plus.common.exception.BusinessException;
import vn.thithu9plus.support.report.Report;
import vn.thithu9plus.support.report.dto.CreateReportRequest;
import vn.thithu9plus.support.report.dto.ReportResponse;
import vn.thithu9plus.support.report.repository.ReportRepository;

import java.util.List;

@Service
public class ReportService {

    private final ReportRepository repository;

    public ReportService(ReportRepository repository) {
        this.repository = repository;
    }

    @Transactional
    public ReportResponse create(long userId, CreateReportRequest req) {
        Report report = new Report();
        report.setQuestionId(req.questionId());
        report.setUserId(userId);
        report.setReason(req.reason());
        report.setDetail(req.detail());
        report.setImagePath(req.imagePath());
        report.setStatus("OPEN");
        return map(repository.save(report));
    }

    @Transactional(readOnly = true)
    public List<ReportResponse> list() {
        return repository.findAllByOrderByIdDesc().stream().map(ReportService::map).toList();
    }

    @Transactional
    public ReportResponse updateStatus(long id, String status) {
        Report report = repository.findById(id)
                .orElseThrow(() -> new BusinessException(404, "REPORT_NOT_FOUND", "Không tìm thấy báo cáo"));
        report.setStatus(status);
        return map(repository.save(report));
    }

    private static ReportResponse map(Report r) {
        return new ReportResponse(r.getId(), r.getQuestionId(), r.getUserId(), r.getReason(),
                r.getDetail(), r.getImagePath(), r.getStatus(), r.getCreatedAt());
    }
}
