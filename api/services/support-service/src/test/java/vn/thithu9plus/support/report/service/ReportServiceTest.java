package vn.thithu9plus.support.report.service;

import org.junit.jupiter.api.Test;
import vn.thithu9plus.common.exception.BusinessException;
import vn.thithu9plus.support.report.Report;
import vn.thithu9plus.support.report.dto.CreateReportRequest;
import vn.thithu9plus.support.report.dto.ReportResponse;
import vn.thithu9plus.support.report.repository.ReportRepository;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class ReportServiceTest {

    private final ReportRepository repository = mock(ReportRepository.class);
    private final ReportService service = new ReportService(repository);

    @Test
    void create_persistsAndReturnsReport() {
        when(repository.save(any(Report.class))).thenAnswer(inv -> {
            Report r = inv.getArgument(0);
            r.setId(42L);
            return r;
        });

        ReportResponse res = service.create(1L, new CreateReportRequest(5L, "SAI_DAP_AN", "đáp án B mới đúng", null));

        assertEquals(42L, res.id());
        assertEquals(5L, res.questionId());
        assertEquals(1L, res.userId());
        assertEquals("OPEN", res.status());
    }

    @Test
    void updateStatus_notFound_throws404() {
        when(repository.findById(99L)).thenReturn(Optional.empty());

        BusinessException ex = assertThrows(BusinessException.class, () -> service.updateStatus(99L, "RESOLVED"));
        assertEquals(404, ex.getStatus());
    }
}
