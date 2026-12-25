package vn.thithu9plus.school.dto;

import java.util.List;

/**
 * Create/replace a school. Checked and normalised by {@code SchoolValidator}, which
 * reports every problem at once in Vietnamese. {@code majors}: null leaves the
 * current majors alone, an empty list removes them all.
 */
public record SchoolRequest(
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
        List<MajorRequest> majors
) {
}
