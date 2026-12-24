package vn.thithu9plus.school.dto;

import java.util.List;

public record SchoolResponse(
        Long id,
        String code,
        String name,
        String region,
        List<Double> scores,
        String tuition,
        Integer employmentRate,
        Double rating,
        String review,
        String description
) {
}
