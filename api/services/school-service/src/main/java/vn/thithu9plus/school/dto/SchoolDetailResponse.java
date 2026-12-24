package vn.thithu9plus.school.dto;

import java.math.BigDecimal;
import java.util.List;

/**
 * Full school profile for the detail page: base fields, derived stats
 * (highest 2025 score, popular score range, top combos) and the majors table.
 */
public record SchoolDetailResponse(
        Long id,
        String code,
        String name,
        String type,
        String region,
        String address,
        String website,
        List<Double> scores,
        String tuition,
        Integer employmentRate,
        Double rating,
        String review,
        String description,
        BigDecimal highestScore2025,
        BigDecimal popularMin,
        BigDecimal popularMax,
        List<String> topCombos,
        List<MajorResponse> majors
) {
}
