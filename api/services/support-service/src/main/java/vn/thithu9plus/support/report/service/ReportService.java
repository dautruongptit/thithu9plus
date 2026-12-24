package vn.thithu9plus.support.report.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.thithu9plus.common.exception.BusinessException;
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
        long id = repository.insert(req.questionId(), userId, req.reason(), req.detail(), req.imagePath());
        return repository.findById(id)
                .orElseThrow(() -> new IllegalStateException("Report not found right after insert"));
    }

    @Transactional(readOnly = true)
    public List<ReportResponse> list() {
        return repository.findAll();
    }

    @Transactional
    public ReportResponse updateStatus(long id, String status) {
        int updated = repository.updateStatus(id, status);
        if (updated == 0) {
            throw new BusinessException(404, "REPORT_NOT_FOUND", "Không tìm thấy báo cáo");
        }
        return repository.findById(id)
                .orElseThrow(() -> new BusinessException(404, "REPORT_NOT_FOUND", "Không tìm thấy báo cáo"));
    }
}
