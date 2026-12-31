package vn.thithu9plus.school.service;

import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Sort;
import vn.thithu9plus.school.domain.AdmissionScore;
import vn.thithu9plus.school.domain.School;
import vn.thithu9plus.school.domain.SchoolMajor;
import vn.thithu9plus.school.dto.AdmissionsResponse;
import vn.thithu9plus.school.dto.MajorSearchResponse;
import vn.thithu9plus.school.repository.AdmissionScoreRepository;
import vn.thithu9plus.school.repository.SchoolRepository;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class MajorSearchServiceTest {

    private final SchoolRepository repository = mock(SchoolRepository.class);
    private final AdmissionScoreRepository scores = mock(AdmissionScoreRepository.class);
    private final MajorSearchService service = new MajorSearchService(repository, scores);

    /** BKA has only what an admin typed; XDA has published figures at two campuses. */
    MajorSearchServiceTest() {
        School bka = school(1L, "BKA", "Đại học Bách khoa Hà Nội", "Hà Nội");
        major(bka, "IT1", "Khoa học máy tính", "A00,A01", "THPT", "28.4", "28.7");
        bka.getMajors().get(0).setScore2026(new BigDecimal("29.1"));
        major(bka, "IT1", "Khoa học máy tính", "K00", "TSA", null, "85");

        School xda = school(2L, "XDA", "Đại học Xây dựng Hà Nội", "Hà Nội");
        List<AdmissionScore> rows = new ArrayList<>();
        rows.add(row("Trụ sở chính", "Hà Nội", "K01", "Kiến trúc", "THPT", 30, "", "", 2025, "22.00", 100, "a"));
        rows.add(row("Trụ sở chính", "Hà Nội", "K01", "Kiến trúc", "THPT", 30, "", "A00", 2026, "23.00", 120, "b"));
        rows.add(row("Trụ sở chính", "Hà Nội", "K01", "Kiến trúc", "THPT", 30, "", "D01", 2026, "22.50", 120, "b"));
        rows.add(row("Phân hiệu TP. Hồ Chí Minh", "TP. Hồ Chí Minh", "K01", "Kiến trúc", "THPT", 30, "", "", 2026,
                "19.00", 40, "b"));
        rows.add(row("Trụ sở chính", "Hà Nội", "K02", "Cấp thoát nước", "THPT", 30, "", "", 2026, "18.00", 60, "b"));
        rows.add(row("Trụ sở chính", "Hà Nội", "K02", "Cấp thoát nước", "VACT", 1200, "", "", 2026, "700", null, "b"));
        rows.add(row("Trụ sở chính", "Hà Nội", "K02", "Cấp thoát nước", "THPT", 30, "SAT", "", 2026, "17.00", null, "b"));

        when(repository.findAll(org.mockito.ArgumentMatchers.any(Sort.class))).thenReturn(List.of(bka, xda));
        when(repository.findByCode("XDA")).thenReturn(Optional.of(xda));
        when(scores.findAll(org.mockito.ArgumentMatchers.any(Sort.class))).thenReturn(rows);
        when(scores.findBySchoolIdOrderById(2L)).thenReturn(rows);
    }

    private static School school(long id, String code, String name, String region) {
        School s = new School();
        s.setId(id);
        s.setCode(code);
        s.setName(name);
        s.setRegion(region);
        return s;
    }

    private static void major(School s, String code, String name, String combos, String method, String s2024, String s2025) {
        SchoolMajor m = new SchoolMajor();
        m.setCode(code);
        m.setName(name);
        m.setCombos(combos);
        m.setMethod(method);
        m.setScore2024(s2024 == null ? null : new BigDecimal(s2024));
        m.setScore2025(s2025 == null ? null : new BigDecimal(s2025));
        m.setQuota(100);
        m.setFloorScore(new BigDecimal("22"));
        s.addMajor(m);
    }

    private static AdmissionScore row(String campus, String province, String code, String name, String method, int scale,
                                      String audience, String combos, int year, String score, Integer quota, String source) {
        return new AdmissionScore(2L, campus, province, code, name, method, scale, audience, combos, year,
                new BigDecimal(score), quota, null, "https://example.test/" + source, null);
    }

    private static MajorSearchService.Filter filter(String q, Integer year, String method, String area, String from) {
        return new MajorSearchService.Filter(q, year, method, null, area, null, null,
                from == null ? null : new BigDecimal(from), null, null);
    }

    private MajorSearchResponse find(MajorSearchService.Filter f) {
        return service.search(f, null, 1, 5);
    }

    @Test
    void groupsBySchool_oneLinePerMajor_highestFirst() {
        MajorSearchResponse r = find(filter(null, 2026, "THPT", null, null));
        assertEquals(List.of("BKA", "XDA"), r.items().stream().map(MajorSearchResponse.Block::code).toList());
        MajorSearchResponse.Block xda = r.items().get(1);
        // K01 at the main campus, K01 at the branch and K02
        assertEquals(3, xda.count());
        assertEquals(List.of("23.00", "19.00", "18.00"),
                xda.rows().stream().map(x -> x.score().toPlainString()).toList());
        assertEquals(1, xda.rows().get(0).others(), "the D01 line of K01 is left for the detail page");
        // a quota repeated on several lines counts once: 120 + 40 + 60
        assertEquals(220, xda.quota());
        assertEquals(List.of("THPT", "VACT"), r.options().methods(), "TSA has no 2026 score");
        assertEquals(List.of(30), r.options().scales());
    }

    @Test
    void theYearBeforeIsShownOnlyForTheSameBlocks() {
        MajorSearchResponse.Block bka = find(filter("bach khoa", 2026, "THPT", null, null)).items().get(0);
        assertEquals(new BigDecimal("28.7"), bka.rows().get(0).previous());
        assertNull(bka.rows().get(0).floorScore(), "the floor on file is 2025's");
        // 2025 had one cut-off for every block, 2026 one per block: they are not compared
        MajorSearchResponse.Block xda = find(filter("kien truc", 2026, "THPT", null, null)).items().get(0);
        assertTrue(xda.rows().stream().allMatch(x -> x.previous() == null));
    }

    @Test
    void aSearchShowsEveryMatchingLine() {
        MajorSearchResponse.Block xda = find(filter("kien truc", 2026, "THPT", null, null)).items().get(0);
        assertEquals(2, xda.count());
        assertEquals(3, xda.rows().size());
    }

    @Test
    void filtersFollowTheCampus_andTheScoreRange() {
        MajorSearchResponse south = find(filter(null, 2026, "THPT", "Miền Nam", null));
        assertEquals(1, south.total());
        assertEquals("Phân hiệu TP. Hồ Chí Minh", south.items().get(0).rows().get(0).campus());
        assertEquals(2, find(filter(null, 2026, "THPT", null, "22.6")).total());
        assertEquals(1, find(filter(null, 2026, "VACT", null, null)).total());
        assertEquals(0, find(filter(null, 2023, "THPT", null, null)).total());
    }

    @Test
    void pagesCountSchools() {
        MajorSearchResponse r = service.search(filter(null, 2026, "THPT", null, null), "score", 9, 1);
        assertEquals(2, r.pages());
        assertEquals(2, r.total());
        assertEquals("XDA", r.items().get(0).code(), "BKA's 29.1 leads, so XDA is on the last page");
    }

    @Test
    void aMajorThatChangedItsCodeKeepsItsHistory() {
        School gha = school(3L, "GHA", "Đại học Giao thông Vận tải", "Hà Nội");
        List<AdmissionScore> rows = List.of(
                row("Trụ sở chính", "Hà Nội", "7220201", "Ngôn ngữ Anh", "THPT", 30, "", "", 2025, "24.00", null, "a"),
                row("Trụ sở chính", "Hà Nội", "GHA01", "Ngôn ngữ Anh", "THPT", 30, "", "", 2026, "24.50", null, "b"),
                // two programmes under one name in the same year stay two
                row("Trụ sở chính", "Hà Nội", "A1", "Kế toán", "THPT", 30, "", "", 2025, "23.00", null, "a"),
                row("Trụ sở chính", "Hà Nội", "A2", "Kế toán", "THPT", 30, "", "", 2025, "21.00", null, "a"),
                row("Trụ sở chính", "Hà Nội", "B1", "Kế toán", "THPT", 30, "", "", 2026, "23.50", null, "b"));
        when(repository.findByCode("GHA")).thenReturn(Optional.of(gha));
        when(scores.findBySchoolIdOrderById(3L)).thenReturn(rows);

        AdmissionsResponse d = service.school("GHA");

        List<AdmissionsResponse.Major> english = d.majors().stream().filter(m -> m.name().equals("Ngôn ngữ Anh")).toList();
        assertEquals(1, english.size());
        assertEquals("GHA01", english.get(0).code(), "the newest code names the line");
        assertEquals(List.of(2025, 2026), List.copyOf(english.get(0).years().keySet()));
        assertEquals(3, d.majors().stream().filter(m -> m.name().equals("Kế toán")).count());
    }

    @Test
    void twoProgrammesUnderOneCodeStayApart() {
        School ntt = school(4L, "NTT", "Đại học Nguyễn Tất Thành", "TP. Hồ Chí Minh");
        List<AdmissionScore> rows = List.of(
                row("", "TP. Hồ Chí Minh", "7340101", "Quản trị kinh doanh", "THPT", 30, "", "", 2025, "15.00", null, "a"),
                row("", "TP. Hồ Chí Minh", "7340101", "Quản trị kinh doanh thực phẩm", "THPT", 30, "", "", 2025, "16.00", null, "a"),
                row("", "TP. Hồ Chí Minh", "7340101", "Quản trị kinh doanh", "THPT", 30, "", "", 2026, "17.00", null, "b"));
        when(repository.findByCode("NTT")).thenReturn(Optional.of(ntt));
        when(scores.findBySchoolIdOrderById(4L)).thenReturn(rows);

        AdmissionsResponse d = service.school("NTT");

        assertEquals(List.of("Quản trị kinh doanh", "Quản trị kinh doanh thực phẩm"),
                d.majors().stream().map(AdmissionsResponse.Major::name).sorted().toList());
        AdmissionsResponse.Major plain = d.majors().stream()
                .filter(m -> m.name().equals("Quản trị kinh doanh")).findFirst().orElseThrow();
        assertEquals(List.of(2025, 2026), List.copyOf(plain.years().keySet()));
    }

    @Test
    void aFewLinesWithBlocksDoNotSpeakForTheSchool() {
        School hnm = school(5L, "HNM", "Đại học Thủ đô Hà Nội", "Hà Nội");
        List<AdmissionScore> rows = List.of(
                row("", "Hà Nội", "7140204", "Giáo dục công dân", "THPT", 30, "Tổ hợp C00", "C00", 2025, "27.95", null, "a"),
                row("", "Hà Nội", "7140204", "Giáo dục công dân", "THPT", 30, "", "", 2025, "27.20", null, "a"),
                row("", "Hà Nội", "7140217", "Sư phạm Ngữ văn", "THPT", 30, "", "", 2025, "27.35", null, "a"));
        when(repository.findByCode("HNM")).thenReturn(Optional.of(hnm));
        when(scores.findBySchoolIdOrderById(5L)).thenReturn(rows);

        assertEquals(List.of(), service.school("HNM").topCombos());

        // once half of the lines name a block, the ones they name are shown
        when(scores.findBySchoolIdOrderById(5L)).thenReturn(rows.subList(0, 2));
        assertEquals(List.of("C00"), service.school("HNM").topCombos());
    }

    @Test
    void theDetailKeepsOneScoreToACell() {
        AdmissionsResponse d = service.school("XDA");
        List<AdmissionsResponse.Major> architecture = d.majors().stream()
                .filter(m -> m.code().equals("K01") && m.campus().equals("Trụ sở chính")).toList();
        assertEquals(3, architecture.size(), "no blocks (2025), A00 and D01 (2026)");
        assertEquals(List.of("https://example.test/a", "https://example.test/b"), d.sources());
        assertEquals(0, architecture.get(0).years().get(2025).source());
        assertEquals("VACT", d.majors().get(d.majors().size() - 1).method());
    }
}
