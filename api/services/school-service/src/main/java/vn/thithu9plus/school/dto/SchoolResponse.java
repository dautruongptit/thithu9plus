package vn.thithu9plus.school.dto;

import java.math.BigDecimal;
import java.util.List;

/**
 * School summary for list + compare cards. The {@code highlight*} fields are a
 * representative major (first by position) so cards can show "Ngành minh họa /
 * Điểm mẫu 2025 / Phương thức / Tổ hợp" without loading the full majors table.
 */
public record SchoolResponse(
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
        // derived from majors (null/empty when a school has no majors yet)
        String highlightMajor,
        BigDecimal highlightScore,
        String highlightMethod,
        List<String> highlightCombos,
        BigDecimal highestScore,
        List<String> topCombos,
        int majorsCount
) {
}
