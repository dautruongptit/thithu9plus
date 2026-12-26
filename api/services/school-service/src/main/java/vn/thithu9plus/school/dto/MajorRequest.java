package vn.thithu9plus.school.dto;

import java.math.BigDecimal;
import java.util.List;

/** One row of the majors table sent by the admin page. Checked by {@code SchoolValidator}. */
public record MajorRequest(
        String code,
        String name,
        List<String> combos,
        String method,
        BigDecimal score2024,
        BigDecimal score2025,
        BigDecimal score2026
) {
}
