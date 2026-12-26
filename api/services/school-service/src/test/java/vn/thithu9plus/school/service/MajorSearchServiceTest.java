package vn.thithu9plus.school.service;

import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Sort;
import vn.thithu9plus.school.domain.School;
import vn.thithu9plus.school.domain.SchoolMajor;
import vn.thithu9plus.school.dto.MajorSearchResponse;
import vn.thithu9plus.school.repository.SchoolRepository;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class MajorSearchServiceTest {

    private final SchoolRepository repository = mock(SchoolRepository.class);
    private final MajorSearchService service = new MajorSearchService(repository);

    MajorSearchServiceTest() {
        School bka = school("BKA", "Đại học Bách khoa Hà Nội", "Hà Nội");
        major(bka, "IT1", "Khoa học máy tính", "A00,A01", "THPT", "28.4", "28.7");
        bka.getMajors().get(0).setScore2026(new BigDecimal("29.1"));
        major(bka, "IT1", "Khoa học máy tính", "K00", "TSA", null, "85");
        School neu = school("NEU", "Đại học Kinh tế Quốc dân", "TP. Hồ Chí Minh");
        major(neu, "BA01", "Quản trị kinh doanh", "A00,D01", "THPT", "27.0", null);
        when(repository.findAll(any(Sort.class))).thenReturn(List.of(bka, neu));
    }

    private static School school(String code, String name, String region) {
        School s = new School();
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

    private MajorSearchResponse find(MajorSearchService.Filter f) {
        return service.search(f, null, 1, 8);
    }

    private static MajorSearchService.Filter filter(String q, Integer year, String area, String group, String band) {
        return new MajorSearchService.Filter(q, year, null, null, area, null, group, band, null);
    }

    @Test
    void showsTheLatestYearOfEachRow_withThe2026QuotaAndThe2025Floor() {
        List<MajorSearchResponse.Row> rows = find(filter(null, null, null, null, null)).items();
        assertEquals(List.of(2026, 2025, 2024), rows.stream().map(MajorSearchResponse.Row::year).toList());
        assertEquals(100, rows.get(0).quota());
        assertNull(rows.get(0).floorScore());
        assertNull(rows.get(1).quota());
        assertEquals(new BigDecimal("22"), rows.get(1).floorScore());
        assertEquals(1, find(filter(null, 2026, null, null, null)).total());
    }

    @Test
    void searchIgnoresAccents() {
        assertEquals(2, find(filter("bach khoa", null, null, null, null)).total());
        assertEquals(1, find(filter("quan tri", null, null, null, null)).total());
    }

    @Test
    void filtersCombine_andAYearWithoutAScoreDropsTheRow() {
        assertEquals(1, find(filter(null, null, "Miền Nam", MajorGroups.BUSINESS, null)).total());
        assertEquals(1, find(filter(null, 2024, null, MajorGroups.IT, null)).total());
        // The TSA score of 85 is on another scale, so the "28 and above" band leaves it out.
        assertEquals(1, find(filter(null, null, null, null, "28")).total());
    }

    @Test
    void pagesAreKeptInRange() {
        MajorSearchResponse r = service.search(filter(null, null, null, null, null), "score", 9, 2);
        assertEquals(2, r.pages());
        assertEquals(1, r.items().size());
        assertEquals(List.of("A00", "A01", "D01", "K00"), r.options().combos());
    }
}
