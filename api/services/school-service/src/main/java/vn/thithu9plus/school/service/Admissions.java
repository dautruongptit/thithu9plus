package vn.thithu9plus.school.service;

import vn.thithu9plus.school.domain.AdmissionScore;
import vn.thithu9plus.school.domain.School;
import vn.thithu9plus.school.domain.SchoolMajor;

import java.math.BigDecimal;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.NavigableMap;
import java.util.Set;
import java.util.TreeMap;
import java.util.stream.Collectors;

/**
 * Turns a school's figures into the lines students read: one major at one campus, under one method and
 * for one audience, with its figure of each year.
 */
final class Admissions {

    /** One published figure, whether it came from the checked files or from the admin's majors table. */
    record Figure(String campus, String province, String code, String name, String method, int scale,
                  String audience, List<String> combos, int year, BigDecimal score, Integer quota,
                  BigDecimal floorScore, String sourceUrl, String note) {
    }

    /**
     * {@code major} is what makes two lines the same major: its campus and its code, or its name when it has no
     * code or changed code from one year to another. {@code years} holds at most one figure per year, oldest first.
     */
    record Line(String major, NavigableMap<Integer, Figure> years) {

        /** The newest figure names the line. */
        Figure latest() {
            return years.lastEntry().getValue();
        }

        /** The newest year with a score, or null when only quota or floor are on file. */
        Integer latestScored() {
            for (Figure f : years.descendingMap().values()) {
                if (f.score() != null) {
                    return f.year();
                }
            }
            return null;
        }
    }

    private Admissions() {
    }

    /** The checked rows of a school; a school without any shows what an admin typed into its majors. */
    static List<Figure> figures(School school, List<AdmissionScore> rows) {
        if (rows != null && !rows.isEmpty()) {
            return rows.stream()
                    .map(r -> new Figure(r.getCampus(), r.getProvince(), r.getMajorCode(), r.getMajorName(),
                            r.getMethod(), r.getScale(), r.getAudience(), SchoolService.splitCombos(r.getCombos()),
                            r.getYear(), r.getScore(), r.getQuota(), r.getFloorScore(), r.getSourceUrl(), r.getNote()))
                    .toList();
        }
        List<Figure> out = new ArrayList<>();
        for (SchoolMajor m : school.getMajors()) {
            // the floor on file is the 2025 one, the quota the 2026 one
            add(out, school, m, 2023, m.getScore2023(), null, null);
            add(out, school, m, 2024, m.getScore2024(), null, null);
            add(out, school, m, 2025, m.getScore2025(), null, m.getFloorScore());
            add(out, school, m, 2026, m.getScore2026(), m.getQuota(), null);
        }
        return out;
    }

    private static void add(List<Figure> out, School school, SchoolMajor m, int year, BigDecimal score,
                            Integer quota, BigDecimal floor) {
        if (score != null || quota != null || floor != null) {
            out.add(new Figure("", school.getRegion(), m.getCode(), m.getName(), m.getMethod(),
                    SchoolValidator.top(m.getMethod()), "", SchoolService.splitCombos(m.getCombos()), year, score,
                    quota, floor, null, null));
        }
    }

    /**
     * Groups figures into lines, in the order they were first seen. Where a school gave one cut-off per
     * block in some year, each block set gets its own line, so that no two scores share a cell.
     */
    static List<Line> lines(List<Figure> figures) {
        Set<String> recoded = recoded(figures);
        Set<String> shared = shared(figures);
        Map<String, List<Figure>> same = new LinkedHashMap<>();
        Map<String, String> majors = new LinkedHashMap<>();
        for (Figure f : figures) {
            String named = named(f);
            String coded = f.campus() + '|' + (f.code().isEmpty() ? f.name() : f.code());
            String major = recoded.contains(named) || shared.contains(coded) ? "=" + named : coded;
            String key = String.join("|", major, f.method(), String.valueOf(f.scale()), f.audience());
            same.computeIfAbsent(key, k -> new ArrayList<>()).add(f);
            majors.put(key, major);
        }
        List<Line> out = new ArrayList<>();
        same.forEach((key, group) -> {
            boolean severalInAYear = group.stream().map(Figure::year).distinct().count() < group.size();
            Map<String, NavigableMap<Integer, Figure>> byBlocks = new LinkedHashMap<>();
            for (Figure f : group) {
                List<String> blocks = new ArrayList<>(f.combos());
                Collections.sort(blocks);
                byBlocks.computeIfAbsent(severalInAYear ? blocks.toString() : "", k -> new TreeMap<>()).put(f.year(), f);
            }
            byBlocks.values().forEach(years -> out.add(new Line(majors.get(key), years)));
        });
        return out;
    }

    /**
     * The majors, by campus and name, that were published under another code in another year. A name carried
     * by two codes in one year means two programmes, and those are left apart.
     */
    private static Set<String> recoded(List<Figure> figures) {
        Map<String, Map<Integer, Set<String>>> codes = new HashMap<>();
        for (Figure f : figures) {
            codes.computeIfAbsent(named(f), k -> new HashMap<>())
                    .computeIfAbsent(f.year(), k -> new HashSet<>()).add(f.code());
        }
        return codes.entrySet().stream()
                .filter(e -> e.getValue().values().stream().allMatch(inYear -> inYear.size() == 1))
                .filter(e -> e.getValue().values().stream().flatMap(Set::stream).distinct().count() > 1)
                .map(Map.Entry::getKey)
                .collect(Collectors.toSet());
    }

    /** The campus and code pairs that carried two names in one year: two programmes, told apart by name. */
    private static Set<String> shared(List<Figure> figures) {
        Map<String, Set<String>> names = new HashMap<>();
        Set<String> out = new HashSet<>();
        for (Figure f : figures) {
            if (f.code().isEmpty()) {
                continue;
            }
            String coded = f.campus() + '|' + f.code();
            Set<String> inYear = names.computeIfAbsent(coded + '|' + f.year(), k -> new HashSet<>());
            inYear.add(named(f));
            if (inYear.size() > 1) {
                out.add(coded);
            }
        }
        return out;
    }

    private static String named(Figure f) {
        return f.campus() + '|' + Normalizer.normalize(f.name(), Normalizer.Form.NFC)
                .toLowerCase(Locale.ROOT).replaceAll("\\s+", " ").strip();
    }
}
