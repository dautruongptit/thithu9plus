package vn.thithu9plus.school.service;

import org.junit.jupiter.api.Test;
import vn.thithu9plus.common.exception.BusinessException;
import vn.thithu9plus.school.domain.School;

import vn.thithu9plus.school.repository.SchoolRepository;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class SchoolServiceTest {

    private final SchoolRepository repository = mock(SchoolRepository.class);
    private final SchoolService service = new SchoolService(repository);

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
