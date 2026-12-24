package vn.thithu9plus.support.report.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateReportRequest(
        @NotNull Long questionId,
        @NotBlank @Size(max = 100) String reason,
        @Size(max = 2000) String detail,
        @Size(max = 500) String imagePath
) {
}
