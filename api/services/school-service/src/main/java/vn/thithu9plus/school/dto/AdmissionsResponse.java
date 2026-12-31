package vn.thithu9plus.school.dto;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

/**
 * A school with all of its published figures, for the detail and comparison pages. The source addresses are
 * long and repeat, so a cell points into {@code sources} by position.
 */
public record AdmissionsResponse(Long id, String code, String name, String type, String region, String address,
                                 String website, String tuition, String description, List<String> topCombos,
                                 List<String> sources, List<Major> majors) {

    /** One line: a major at a campus, under a method, for an audience. {@code years} is keyed by year. */
    public record Major(String campus, String code, String name, String group, String method, int scale,
                        String audience, List<String> combos, Map<Integer, Cell> years) {
    }

    public record Cell(BigDecimal score, Integer quota, BigDecimal floorScore, List<String> combos, Integer source,
                       String note) {
    }
}
