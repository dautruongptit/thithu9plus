package vn.thithu9plus.school.dto;

import java.math.BigDecimal;
import java.util.List;

/** One page of the benchmark table, with the choices for its filters. */
public record MajorSearchResponse(List<Row> items, int total, int pages, Options options) {

    /** {@code year} is the year of {@code score}; the floor score goes with 2025 and the quota with 2026. */
    public record Row(String schoolCode, String schoolName, String province, String code, String name,
                      List<String> combos, String method, BigDecimal floorScore, BigDecimal score, Integer quota,
                      Integer year) {
    }

    public record Options(List<String> combos, List<String> provinces, List<String> groups) {
    }
}
