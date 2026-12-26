package vn.thithu9plus.school.service;

import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.thithu9plus.school.domain.School;
import vn.thithu9plus.school.domain.SchoolMajor;
import vn.thithu9plus.school.dto.MajorSearchResponse;
import vn.thithu9plus.school.repository.SchoolRepository;

import java.math.BigDecimal;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.TreeSet;

/**
 * The benchmark table: one row per major and method. It filters in memory, which is
 * enough for a few thousand rows and lets the search ignore Vietnamese accents.
 */
@Service
public class MajorSearchService {

    private static final int MAX_PAGE_SIZE = 50;

    /** Every filter is optional. {@code band}: "28", "26", "24" or "0" (below 24), THPT scale only. */
    public record Filter(String q, Integer year, String method, String combo, String area, String province,
                         String group, String band, List<String> schools) {
    }

    private final SchoolRepository repository;

    public MajorSearchService(SchoolRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public MajorSearchResponse search(Filter f, String sort, int page, int size) {
        List<School> schools = repository.findAll(Sort.by("id"));
        String words = fold(f.q());
        List<MajorSearchResponse.Row> rows = new ArrayList<>();
        TreeSet<String> combos = new TreeSet<>();
        TreeSet<String> provinces = new TreeSet<>();
        TreeSet<String> groups = new TreeSet<>();

        for (School s : schools) {
            if (s.getRegion() != null) {
                provinces.add(s.getRegion());
            }
            for (SchoolMajor m : s.getMajors()) {
                List<String> own = SchoolService.splitCombos(m.getCombos());
                String group = MajorGroups.of(m.getName());
                combos.addAll(own);
                groups.add(group);

                Integer year = f.year() == null ? latestYear(m) : f.year();
                BigDecimal score = year == null ? null : score(m, year);
                if (f.year() != null && score == null) {
                    continue;
                }
                if (given(f.method()) && !f.method().equalsIgnoreCase(m.getMethod())
                        || given(f.combo()) && !own.contains(f.combo())
                        || given(f.area()) && !f.area().equals(MajorGroups.area(s.getRegion()))
                        || given(f.province()) && !f.province().equals(s.getRegion())
                        || given(f.group()) && !f.group().equals(group)
                        || given(f.band()) && !inBand(f.band(), m.getMethod(), score)
                        || f.schools() != null && !f.schools().contains(s.getCode())) {
                    continue;
                }
                if (!words.isEmpty() && !fold(s.getName() + " " + s.getCode() + " " + m.getName() + " " + m.getCode())
                        .contains(words)) {
                    continue;
                }
                // the floor on file is the 2025 one, the quota the 2026 one
                rows.add(new MajorSearchResponse.Row(s.getCode(), s.getName(), s.getRegion(), m.getCode(), m.getName(),
                        own, m.getMethod(), year != null && year == 2025 ? m.getFloorScore() : null, score,
                        year != null && year == 2026 ? m.getQuota() : null, year));
            }
        }
        if ("score".equals(sort)) {
            // Scores of different methods do not compare, so each method stays together.
            rows.sort(Comparator.comparingInt((MajorSearchResponse.Row r) -> SchoolValidator.METHODS.indexOf(r.method()))
                    .thenComparing(MajorSearchResponse.Row::score, Comparator.nullsLast(Comparator.reverseOrder())));
        }

        int per = Math.max(1, Math.min(size, MAX_PAGE_SIZE));
        int pages = Math.max(1, (rows.size() + per - 1) / per);
        int from = (Math.max(1, Math.min(page, pages)) - 1) * per;
        return new MajorSearchResponse(rows.subList(from, Math.min(from + per, rows.size())), rows.size(), pages,
                new MajorSearchResponse.Options(List.copyOf(combos), List.copyOf(provinces), List.copyOf(groups)));
    }

    private static Integer latestYear(SchoolMajor m) {
        return m.getScore2026() != null ? Integer.valueOf(2026)
                : m.getScore2025() != null ? Integer.valueOf(2025)
                : m.getScore2024() != null ? Integer.valueOf(2024)
                : m.getScore2023() != null ? Integer.valueOf(2023) : null;
    }

    private static BigDecimal score(SchoolMajor m, int year) {
        return switch (year) {
            case 2026 -> m.getScore2026();
            case 2025 -> m.getScore2025();
            case 2024 -> m.getScore2024();
            case 2023 -> m.getScore2023();
            default -> null;
        };
    }

    private static boolean inBand(String band, String method, BigDecimal score) {
        if (score == null || !"THPT".equalsIgnoreCase(method)) {
            return false;
        }
        double x = score.doubleValue();
        return switch (band) {
            case "28" -> x >= 28;
            case "26" -> x >= 26 && x < 28;
            case "24" -> x >= 24 && x < 26;
            case "0" -> x < 24;
            default -> true;
        };
    }

    private static boolean given(String s) {
        return s != null && !s.isBlank();
    }

    /** Lower case without accents, so "bach khoa" finds "Bách khoa". */
    private static String fold(String s) {
        if (s == null) {
            return "";
        }
        return Normalizer.normalize(s.strip().toLowerCase(Locale.ROOT).replace('đ', 'd'), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "");
    }
}
