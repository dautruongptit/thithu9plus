package vn.thithu9plus.school.service;

import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.thithu9plus.common.exception.BusinessException;
import vn.thithu9plus.school.domain.AdmissionScore;
import vn.thithu9plus.school.domain.School;
import vn.thithu9plus.school.dto.AdmissionsResponse;
import vn.thithu9plus.school.dto.MajorSearchResponse;
import vn.thithu9plus.school.repository.AdmissionScoreRepository;
import vn.thithu9plus.school.repository.SchoolRepository;
import vn.thithu9plus.school.service.Admissions.Figure;
import vn.thithu9plus.school.service.Admissions.Line;

import java.math.BigDecimal;
import java.text.Collator;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.TreeSet;
import java.util.stream.Collectors;

/**
 * The benchmark lookup, school by school. It filters in memory, which is enough for some tens of
 * thousands of figures and lets the search ignore Vietnamese accents.
 */
@Service
public class MajorSearchService {

    private static final int MAX_PAGE_SIZE = 500;
    private static final int TOP_MAJORS = 5;    // what a school shows before a search or a filter on majors
    private static final int MAX_ROWS = 100;    // of one school in a search; the rest is on its own page
    private static final List<String> METHOD_ORDER =
            List.of("THPT", "THPT40", "HOCBA", "VACT", "HSA", "TSA", "SPT", "VSAT", "TONGHOP", "KHAC");

    /** Every filter is optional. {@code from} and {@code to} bound the score of the year shown. */
    public record Filter(String q, Integer year, String method, String combo, String area, String province,
                         String group, BigDecimal from, BigDecimal to, List<String> schools) {

        /** A search or a filter on majors shows every match, not only a school's highest cut-offs. */
        boolean narrowed() {
            return given(q) || given(combo) || given(group) || from != null || to != null;
        }
    }

    /** A line that passed the filters, with the figure of the year shown (null when that year has none). */
    private record Match(Line line, Integer year, Figure figure) {

        BigDecimal score() {
            return figure == null ? null : figure.score();
        }

        /** Scores out of different totals only compare as a share of their own. */
        double share() {
            return score() == null ? -1 : score().doubleValue() / figure.scale();
        }
    }

    private final SchoolRepository repository;
    private final AdmissionScoreRepository scores;

    public MajorSearchService(SchoolRepository repository, AdmissionScoreRepository scores) {
        this.repository = repository;
        this.scores = scores;
    }

    @Transactional(readOnly = true)
    public MajorSearchResponse search(Filter f, String sort, int page, int size) {
        Map<Long, List<AdmissionScore>> rows = scores.findAll(Sort.by("id")).stream()
                .collect(Collectors.groupingBy(AdmissionScore::getSchoolId));
        String words = fold(f.q());
        TreeSet<String> combos = new TreeSet<>();
        TreeSet<String> provinces = new TreeSet<>();
        TreeSet<String> groups = new TreeSet<>();
        TreeSet<String> methods = new TreeSet<>(Comparator.comparingInt(MajorSearchService::order)
                .thenComparing(Comparator.naturalOrder()));
        TreeSet<Integer> scales = new TreeSet<>();
        record Found(MajorSearchResponse.Block block, double top) {
        }
        List<Found> found = new ArrayList<>();

        for (School s : repository.findAll(Sort.by("id"))) {
            if (s.getRegion() != null) {
                provinces.add(s.getRegion());
            }
            List<Match> matches = new ArrayList<>();
            List<Match> all = new ArrayList<>();    // of the year and method, whatever the other filters
            for (Line line : Admissions.lines(Admissions.figures(s, rows.get(s.getId())))) {
                Figure latest = line.latest();
                String group = MajorGroups.of(latest.name());
                groups.add(group);
                line.years().values().forEach(x -> combos.addAll(x.combos()));
                if (latest.province() != null) {
                    provinces.add(latest.province());
                }
                Integer year = f.year() == null ? line.latestScored() : f.year();
                Figure shown = year == null ? null : line.years().get(year);
                if (shown != null && shown.score() != null) {
                    methods.add(shown.method());
                }
                if (given(f.method()) && !f.method().equalsIgnoreCase(latest.method())
                        || f.year() != null && (shown == null || shown.score() == null)) {
                    continue;
                }
                Match match = new Match(line, year, shown);
                all.add(match);
                if (shown != null) {
                    scales.add(shown.scale());
                }
                List<String> blocks = shown == null ? latest.combos() : shown.combos();
                String province = latest.province();
                if (given(f.combo()) && !blocks.contains(f.combo())
                        || given(f.area()) && !f.area().equals(MajorGroups.area(province))
                        || given(f.province()) && !f.province().equals(province)
                        || given(f.group()) && !f.group().equals(group)
                        || !within(match.score(), f.from(), f.to())
                        || f.schools() != null && !f.schools().contains(s.getCode())) {
                    continue;
                }
                if (!words.isEmpty() && !fold(String.join(" ", s.getName(), s.getCode(), latest.name(), latest.code(),
                        latest.campus())).contains(words)) {
                    continue;
                }
                matches.add(match);
            }
            if (!matches.isEmpty()) {
                found.add(new Found(block(s, matches, all, f.narrowed()),
                        matches.stream().mapToDouble(Match::share).max().orElse(-1)));
            }
        }

        Collator vietnamese = Collator.getInstance(Locale.forLanguageTag("vi"));
        Comparator<Found> byName = Comparator.comparing(x -> x.block().name(), vietnamese::compare);
        found.sort("score".equals(sort) ? Comparator.comparingDouble(Found::top).reversed().thenComparing(byName) : byName);

        int per = Math.max(1, Math.min(size, MAX_PAGE_SIZE));
        int pages = Math.max(1, (found.size() + per - 1) / per);
        int from = (Math.max(1, Math.min(page, pages)) - 1) * per;
        return new MajorSearchResponse(
                found.subList(from, Math.min(from + per, found.size())).stream().map(Found::block).toList(),
                found.size(), pages,
                new MajorSearchResponse.Options(List.copyOf(combos), List.copyOf(provinces), List.copyOf(groups),
                        List.copyOf(methods), List.copyOf(scales)));
    }

    private static MajorSearchResponse.Block block(School s, List<Match> matches, List<Match> all, boolean narrowed) {
        Comparator<Match> highest = Comparator.comparingDouble(Match::share).reversed();
        Map<String, List<Match>> majors = matches.stream()
                .collect(Collectors.groupingBy(m -> m.line().major(), LinkedHashMap::new, Collectors.toList()));
        List<MajorSearchResponse.Row> rows;
        boolean more;
        if (narrowed) {
            rows = matches.stream().sorted(highest).limit(MAX_ROWS).map(m -> row(m, 0)).toList();
            more = matches.size() > rows.size();
        } else {
            // one line per major, its highest, so that one major does not fill the list
            rows = majors.values().stream()
                    .map(lines -> Map.entry(lines.stream().min(highest).orElseThrow(), lines.size() - 1))
                    .sorted(Map.Entry.comparingByKey(highest))
                    .limit(TOP_MAJORS)
                    .map(e -> row(e.getKey(), e.getValue()))
                    .toList();
            more = majors.size() > rows.size();
        }

        // a major's quota is repeated on each of its lines, so it counts once
        Map<String, Integer> quotas = new LinkedHashMap<>();
        BigDecimal floor = null;
        for (Match m : all) {
            Figure x = m.figure();
            if (x == null) {
                continue;
            }
            quotas.merge(m.line().major(), x.quota() == null ? 0 : x.quota(), Math::max);
            if (x.floorScore() != null && (floor == null || x.floorScore().compareTo(floor) < 0)) {
                floor = x.floorScore();
            }
        }
        Integer quota = quotas.isEmpty() || quotas.containsValue(0) ? null
                : quotas.values().stream().mapToInt(Integer::intValue).sum();
        return new MajorSearchResponse.Block(s.getCode(), s.getName(), s.getRegion(), majors.size(), more, quota,
                floor, rows);
    }

    private static MajorSearchResponse.Row row(Match m, int others) {
        Figure x = m.figure() == null ? m.line().latest() : m.figure();
        Figure before = m.year() == null ? null : m.line().years().get(m.year() - 1);
        return new MajorSearchResponse.Row(x.campus(), x.code(), x.name(), x.method(), x.scale(), x.audience(),
                x.combos(), m.year(), m.score(), before == null ? null : before.score(),
                m.figure() == null ? null : x.quota(), m.figure() == null ? null : x.floorScore(), others);
    }

    /** Everything published for one school. */
    @Transactional(readOnly = true)
    public AdmissionsResponse school(String code) {
        School s = repository.findByCode(code)
                .orElseThrow(() -> new BusinessException(404, "SCHOOL_NOT_FOUND", "Không tìm thấy trường"));
        List<Line> lines = Admissions.lines(Admissions.figures(s, scores.findBySchoolIdOrderById(s.getId())));
        List<String> sources = lines.stream().flatMap(l -> l.years().values().stream()).map(Figure::sourceUrl)
                .filter(Objects::nonNull).distinct().toList();
        List<AdmissionsResponse.Major> majors = new ArrayList<>();
        for (Line line : lines) {
            Figure latest = line.latest();
            Map<Integer, AdmissionsResponse.Cell> years = new LinkedHashMap<>();
            line.years().forEach((year, x) -> years.put(year, new AdmissionsResponse.Cell(x.score(), x.quota(),
                    x.floorScore(), x.combos(), x.sourceUrl() == null ? null : sources.indexOf(x.sourceUrl()), x.note())));
            majors.add(new AdmissionsResponse.Major(latest.campus(), latest.code(), latest.name(),
                    MajorGroups.of(latest.name()), latest.method(), latest.scale(), latest.audience(), latest.combos(), years));
        }
        majors.sort(Comparator.comparingInt((AdmissionsResponse.Major m) -> order(m.method())));
        return new AdmissionsResponse(s.getId(), s.getCode(), s.getName(), s.getType(), s.getRegion(), s.getAddress(),
                s.getWebsite(), s.getTuition(), s.getDescription(), topCombos(majors), sources, majors);
    }

    /**
     * The blocks most majors accept, by the THPT exam where the school uses it. None when most lines name no
     * block: a few special ones would then speak for the whole school.
     */
    private static List<String> topCombos(List<AdmissionsResponse.Major> majors) {
        List<AdmissionsResponse.Major> thpt = majors.stream().filter(m -> m.method().startsWith("THPT")).toList();
        List<AdmissionsResponse.Major> among = thpt.isEmpty() ? majors : thpt;
        if (among.stream().filter(m -> !m.combos().isEmpty()).count() * 2 < among.size()) {
            return List.of();
        }
        Map<String, Long> uses = among.stream().flatMap(m -> m.combos().stream())
                .collect(Collectors.groupingBy(c -> c, LinkedHashMap::new, Collectors.counting()));
        return uses.entrySet().stream().sorted(Map.Entry.<String, Long>comparingByValue().reversed())
                .limit(5).map(Map.Entry::getKey).toList();
    }

    private static int order(String method) {
        int at = METHOD_ORDER.indexOf(method);
        return at < 0 ? METHOD_ORDER.size() : at;
    }

    private static boolean within(BigDecimal score, BigDecimal from, BigDecimal to) {
        if (from == null && to == null) {
            return true;
        }
        return score != null && (from == null || score.compareTo(from) >= 0) && (to == null || score.compareTo(to) <= 0);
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
