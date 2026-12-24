package vn.thithu9plus.support.report.dto;

import java.time.Instant;

public record ReportResponse(
        Long id,
        Long questionId,
        Long userId,
        String reason,
        String detail,
        String imagePath,
        String status,
        Instant createdAt
) {
}
