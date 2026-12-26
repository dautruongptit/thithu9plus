package vn.thithu9plus.school.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.test.util.ReflectionTestUtils;
import vn.thithu9plus.common.exception.BusinessException;
import vn.thithu9plus.school.domain.RetiredSchoolCode;
import vn.thithu9plus.school.domain.School;
import vn.thithu9plus.school.domain.SchoolMajor;
import vn.thithu9plus.school.dto.MajorRequest;
import vn.thithu9plus.school.dto.SchoolRequest;
import vn.thithu9plus.school.repository.RetiredSchoolCodeRepository;
import vn.thithu9plus.school.repository.SchoolRepository;
import vn.thithu9plus.school.seed.SchoolSeeder;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** Creating, editing and deleting schools with their majors table. */
class SchoolAdminTest {

    private final SchoolRepository repository = mock(SchoolRepository.class);
    private final RetiredSchoolCodeRepository retiredCodes = mock(RetiredSchoolCodeRepository.class);
    private final SchoolService service = new SchoolService(repository, retiredCodes);

    @BeforeEach
    void setUp() {
        when(repository.saveAndFlush(any(School.class))).thenAnswer(i -> i.getArgument(0));
    }

    private static MajorRequest row(String code, String name, String method, String s24, String s25, String... combos) {
        return new MajorRequest(code, name, List.of(combos), method,
                s24 == null ? null : new BigDecimal(s24), s25 == null ? null : new BigDecimal(s25), null);
    }

    private static SchoolRequest school(String code, String name, String website, List<MajorRequest> majors) {
        return new SchoolRequest(code, name, "Công lập", "Hà Nội", null, website, null, null, null, null, null, null, majors);
    }

    private static SchoolRequest withMajors(MajorRequest... majors) {
        return school("BKA", "Bách khoa", null, List.of(majors));
    }

    private String createError(SchoolRequest req) {
        BusinessException ex = assertThrows(BusinessException.class, () -> service.create(req));
        assertEquals(400, ex.getStatus());
        verify(repository, never()).saveAndFlush(any());
        return ex.getMessage();
    }

    private School existing(long id, String code) {
        School s = new School();
        s.setId(id);
        s.setCode(code);
        s.setName("Trường " + code);
        when(repository.findById(id)).thenReturn(Optional.of(s));
        when(repository.findByCode(code)).thenReturn(Optional.of(s));
        return s;
    }

    @Test
    void create_normalisesTextCodesAndCombos() {
        service.create(school(" bka ", " Bách khoa ", "hust.edu.vn",
                List.of(row("it-e10", " AI ", "thpt", "27.9", "28.10", "a00", "A01", " a00 "))));

        ArgumentCaptor<School> saved = ArgumentCaptor.forClass(School.class);
        verify(repository).saveAndFlush(saved.capture());
        School s = saved.getValue();
        assertEquals("BKA", s.getCode());
        assertEquals("Bách khoa", s.getName());
        SchoolMajor m = s.getMajors().get(0);
        assertEquals("IT-E10", m.getCode());
        assertEquals("AI", m.getName());
        assertEquals("THPT", m.getMethod());
        assertEquals("A00,A01", m.getCombos());
        assertSame(s, m.getSchool());
    }

    @Test
    void scoreLimits_dependOnTheMethod() {
        service.create(withMajors(row("A", "a", "THPT", "0", "30", "A00"), row("A", "a", "TSA", null, "100")));
        verify(repository).saveAndFlush(any());
    }

    @Test
    void create_reportsEveryProblemWithItsRow() {
        String msg = createError(school("", "  ", "not a site", List.of(
                row("IT1", "Khoa học máy tính", "THPT", "30.01", "-1", "A00"),
                row("IT1", "Lặp lại", "THPT", null, "100.5", "A00"),
                row("đh", "", "DGNL", null, null))));
        assertTrue(msg.contains("Mã trường không được để trống"), msg);
        assertTrue(msg.contains("Tên trường không được để trống"), msg);
        assertTrue(msg.contains("Website không hợp lệ"), msg);
        assertTrue(msg.contains("Ngành dòng 1: điểm 2024 phải từ 0 đến 30 (THPT)"), msg);
        assertTrue(msg.contains("Ngành dòng 1: điểm 2025 phải từ 0 đến 30 (THPT)"), msg);
        assertTrue(msg.contains("Ngành dòng 2: trùng mã IT1 (THPT) với dòng 1"), msg);
        assertTrue(msg.contains("lỗi khác"), msg);
    }

    @Test
    void create_rejectsBadCombosTooManyDecimalsAndTsaOver100() {
        assertTrue(createError(withMajors(row("A", "a", "THPT", null, null, "Toán"))).contains("tổ hợp"));
        assertTrue(createError(withMajors(row("A", "a", "THPT", null, null))).contains("ít nhất một tổ hợp"));
        assertTrue(createError(withMajors(row("A", "a", "THPT", null, "28.755", "A00"))).contains("2 chữ số thập phân"));
        assertTrue(createError(withMajors(row("A", "a", "TSA", "100.01", null))).contains("từ 0 đến 100 (TSA)"));
        assertTrue(createError(withMajors(row("A", "a", "HB", null, null, "A00"))).contains("THPT hoặc TSA"));
        assertTrue(createError(school("a/b", "x", null, null)).contains("Mã trường"));
        List<MajorRequest> withNull = new ArrayList<>();
        withNull.add(null);
        assertTrue(createError(school("BKA", "x", null, withNull)).contains("dòng trống"));
    }

    @Test
    void duplicateCode_is409_onCreateAndOnRename() {
        existing(1L, "BKA");
        existing(2L, "NEU");
        BusinessException create = assertThrows(BusinessException.class, () -> service.create(withMajors()));
        BusinessException rename = assertThrows(BusinessException.class, () -> service.update(2L, withMajors()));
        assertEquals(409, create.getStatus());
        assertEquals(409, rename.getStatus());
        assertEquals("Mã trường BKA đã dùng cho Trường BKA", create.getMessage());
    }

    @Test
    void update_editsMajorsInPlace_addsRemovesAndReorders() {
        School s = existing(1L, "BKA");
        for (String code : List.of("IT1", "IT2")) {
            SchoolMajor m = new SchoolMajor();
            m.setCode(code);
            m.setName(code);
            m.setMethod("THPT");
            m.setPosition(s.getMajors().size());
            s.addMajor(m);
        }
        SchoolMajor it2 = s.getMajors().get(1);

        var response = service.update(1L, withMajors(row("NEW", "Mới", "THPT", null, "25", "A00"), row("IT2", "Đổi tên", "THPT", "26", "27", "A01")));

        assertEquals(2, s.getMajors().size());
        assertTrue(s.getMajors().contains(it2), "the existing row must be reused, not re-inserted");
        assertEquals("Đổi tên", it2.getName());
        assertEquals(1, it2.getPosition());
        assertEquals("Mới", response.highlightMajor(), "first row in the form is the highlighted major");
        verify(retiredCodes, never()).save(any());
    }

    @Test
    void update_withoutMajors_keepsThem_andAnEmptyListClearsThem() {
        School s = existing(1L, "BKA");
        SchoolMajor m = new SchoolMajor();
        m.setCode("IT1");
        m.setName("x");
        s.addMajor(m);
        service.update(1L, school("BKA", "Tên mới", null, null));
        assertEquals(1, s.getMajors().size());
        service.update(1L, school("BKA", "Tên mới", null, List.of()));
        assertTrue(s.getMajors().isEmpty());
    }

    @Test
    void deletedOrRenamedSeedSchool_isNotSeededAgain() {
        List<String> retired = new ArrayList<>();
        when(retiredCodes.save(any())).thenAnswer(i -> {
            retired.add(i.<RetiredSchoolCode>getArgument(0).getCode());
            return i.getArgument(0);
        });
        when(retiredCodes.existsById(anyString())).thenAnswer(i -> retired.contains(i.<String>getArgument(0)));
        existing(1L, "BKA");
        existing(2L, "NEU");
        service.delete(1L);
        service.update(2L, school("KTQD", "Kinh tế quốc dân", null, null));
        assertEquals(List.of("BKA", "NEU"), retired);

        when(repository.findByCode(anyString())).thenReturn(Optional.empty());
        SchoolSeeder seeder = new SchoolSeeder(repository, retiredCodes);
        ReflectionTestUtils.setField(seeder, "enabled", true);
        seeder.run();

        ArgumentCaptor<School> seeded = ArgumentCaptor.forClass(School.class);
        verify(repository, org.mockito.Mockito.atLeastOnce()).save(seeded.capture());
        List<String> codes = seeded.getAllValues().stream().map(School::getCode).toList();
        assertEquals(4, codes.size());
        assertFalse(codes.contains("BKA") || codes.contains("NEU"));
    }
}
