package vn.thithu9plus.school.service;

import org.junit.jupiter.api.Test;
import vn.thithu9plus.common.exception.BusinessException;
import vn.thithu9plus.school.domain.School;
import vn.thithu9plus.school.domain.SchoolMajor;
import vn.thithu9plus.school.dto.SchoolDetailResponse;

import vn.thithu9plus.school.repository.RetiredSchoolCodeRepository;
import vn.thithu9plus.school.repository.SchoolRepository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class SchoolServiceTest {

    private final SchoolRepository repository = mock(SchoolRepository.class);
    private final SchoolService service = new SchoolService(repository, mock(RetiredSchoolCodeRepository.class));

    private School school(long id, String code, String name, String region, List<Double> scores,
                          String tuition, Integer emp, Double rating, String review) {
        School s = new School();
        s.setId(id);
        s.setCode(code);
        s.setName(name);
        s.setRegion(region);
        s.setScores(scores);
        s.setTuition(tuition);
        s.setEmploymentRate(emp);
        s.setRating(rating);
        s.setReview(review);
        return s;
    }

    @Test
    void get_notFound_throws404() {
        when(repository.findById(1L)).thenReturn(Optional.empty());
        BusinessException ex = assertThrows(BusinessException.class, () -> service.get(1L));
        assertEquals(404, ex.getStatus());
    }

    @Test
    void compare_tooMany_throws400() {
        BusinessException ex = assertThrows(BusinessException.class,
                () -> service.compare(List.of(1L, 2L, 3L, 4L)));
        assertEquals(400, ex.getStatus());
    }

    private SchoolMajor major(String code, String name, String combos, String method, double s24, double s25) {
        SchoolMajor m = new SchoolMajor();
        m.setCode(code);
        m.setName(name);
        m.setCombos(combos);
        m.setMethod(method);
        m.setScore2024(BigDecimal.valueOf(s24));
        m.setScore2025(BigDecimal.valueOf(s25));
        return m;
    }

    @Test
    void getByCode_mapsMajorsStatsAndDelta() {
        School s = school(1L, "BKA", "ĐH Bách khoa HN", "Hà Nội", List.of(), null, null, null, null);
        s.setType("Công lập");
        s.addMajor(major("IT1", "Khoa học máy tính", "A00,A01", "THPT", 28.4, 28.7));
        s.addMajor(major("EE2", "Điều khiển & Tự động hóa", "A00, A01", "THPT", 27.6, 27.4));
        s.addMajor(major("IT1", "Khoa học máy tính", "K00", "TSA", 83.5, 85.0));
        when(repository.findByCode("BKA")).thenReturn(Optional.of(s));

        SchoolDetailResponse d = service.getByCode("BKA");
        assertEquals("Công lập", d.type());
        assertEquals(3, d.majors().size());
        // Headline stats use THPT only, so the 85.0 TSA score is ignored.
        assertEquals(0, new BigDecimal("28.7").compareTo(d.highestScore2025()));
        assertEquals(0, new BigDecimal("27.4").compareTo(d.popularMin()));
        assertEquals(0, new BigDecimal("28.7").compareTo(d.popularMax()));
        assertEquals(List.of("A00", "A01"), d.majors().get(0).combos());
        assertEquals(0, new BigDecimal("0.3").compareTo(d.majors().get(0).delta()));
        assertEquals(List.of("A00", "A01", "K00"), d.topCombos());
    }

    @Test
    void getByCode_notFound_throws404() {
        when(repository.findByCode("XXX")).thenReturn(Optional.empty());
        BusinessException ex = assertThrows(BusinessException.class, () -> service.getByCode("XXX"));
        assertEquals(404, ex.getStatus());
    }

    @Test
    void compare_valid_returnsSchools() {
        when(repository.findByIdInOrderById(List.of(1L, 2L))).thenReturn(List.of(
                school(1L, "BKA", "ĐH Bách khoa HN", "Miền Bắc", List.of(26.2, 27.1, 27.6),
                        "28-35 triệu/năm", 96, 4.6, "tốt"),
                school(2L, "NEU", "ĐH Kinh tế QD", "Miền Bắc", List.of(25.8, 26.4, 26.9),
                        "20-28 triệu/năm", 94, 4.4, "ổn")));

        assertEquals(2, service.compare(List.of(1L, 2L)).size());
    }
}
