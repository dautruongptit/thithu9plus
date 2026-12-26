package vn.thithu9plus.school.dto;

import java.math.BigDecimal;
import java.util.List;

/**
 * One admission-benchmark row for a major. {@code delta} is 2025 - 2024 (null
 * when either year is missing). {@code method} is a code: {@code THPT}, {@code THPT40}, {@code TSA} or {@code TONGHOP}.
 */
public record MajorResponse(
        String code,
        String name,
        List<String> combos,
        String method,
        BigDecimal score2024,
        BigDecimal score2025,
        BigDecimal delta,
        BigDecimal score2023,
        BigDecimal floorScore,
        Integer quota,
        String group,
        BigDecimal score2026
) {
}
