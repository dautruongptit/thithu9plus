package vn.thithu9plus.school.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

public record SchoolRequest(
        @NotBlank @Size(max = 50) String code,
        @NotBlank @Size(max = 255) String name,
        @Size(max = 100) String region,
        List<Double> scores,
        @Size(max = 100) String tuition,
        Integer employmentRate,
        Double rating,
        @Size(max = 1000) String review,
        String description
) {
}
