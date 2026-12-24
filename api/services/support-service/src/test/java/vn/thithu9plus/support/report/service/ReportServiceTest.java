package vn.thithu9plus.support.report.service;

import org.junit.jupiter.api.Test;
import vn.thithu9plus.common.exception.BusinessException;
import vn.thithu9plus.support.report.dto.CreateReportRequest;
import vn.thithu9plus.support.report.dto.ReportResponse;
import vn.thithu9plus.support.report.repository.ReportRepository;

import java.time.Instant;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class ReportServiceTest {

    private final ReportRepository repository = mock(ReportRepository.class);
    private final ReportService service = new ReportService(repository);

    @Test
    void create_persistsAndReturnsReport() {
        when(repository.insert(eq(5L), eq(1L), eq("SAI_DAP_AN"), any(), any())).thenReturn(42L);
        when(repository.findById(42L)).thenReturn(Optional.of(new ReportResponse(
                42L, 5L, 1L, "SAI_DAP_AN", "đáp án B mới đúng", null, "OPEN", Instant.now())));

        ReportResponse res = service.create(1L, new CreateReportRequest(5L, "SAI_DAP_AN", "đáp án B mới đúng", null));

        assertEquals(42L, res.id());
        assertEquals("OPEN", res.status());
        assertEquals(5L, res.questionId());
    }

    @Test
    void updateStatus_notFound_throws404() {
        when(repository.updateStatus(99L, "RESOLVED")).thenReturn(0);

        BusinessException ex = assertThrows(BusinessException.class, () -> service.updateStatus(99L, "RESOLVED"));
        assertEquals(404, ex.getStatus());
    }
}
