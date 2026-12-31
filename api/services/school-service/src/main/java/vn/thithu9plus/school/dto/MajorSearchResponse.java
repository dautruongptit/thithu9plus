package vn.thithu9plus.school.dto;

import java.math.BigDecimal;
import java.util.List;

/** One page of the lookup, school by school, with the choices for its filters. */
public record MajorSearchResponse(List<Block> items, int total, int pages, Options options) {

    /**
     * A school and its matching lines. {@code count} is how many majors match; {@code more} says that
     * {@code rows} leaves some of them out. {@code quota} and {@code floorScore} are worked out from all of
     * the school's majors of the chosen year and method; {@code quota} is null unless every major has one.
     */
    public record Block(String code, String name, String province, int count, boolean more, Integer quota,
                        BigDecimal floorScore, List<Row> rows) {
    }

    /**
     * {@code score} is that of {@code year}, out of {@code scale}; {@code previous} is the year before.
     * {@code others} counts the lines of the same major that {@code rows} leaves out.
     */
    public record Row(String campus, String code, String name, String method, int scale, String audience,
                      List<String> combos, Integer year, BigDecimal score, BigDecimal previous, Integer quota,
                      BigDecimal floorScore, int others) {
    }

    /** {@code methods} have figures in the chosen year; {@code scales} are those of the chosen method. */
    public record Options(List<String> combos, List<String> provinces, List<String> groups, List<String> methods,
                          List<Integer> scales) {
    }
}
