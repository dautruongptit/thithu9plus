package vn.thithu9plus.school.web;

import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import vn.thithu9plus.common.security.JwtUtil;
import vn.thithu9plus.common.web.GlobalExceptionHandler;
import vn.thithu9plus.school.auth.AuthSupport;
import vn.thithu9plus.school.domain.School;
import vn.thithu9plus.school.repository.RetiredSchoolCodeRepository;
import vn.thithu9plus.school.repository.SchoolRepository;
import vn.thithu9plus.school.service.SchoolService;

import java.util.List;
import java.util.Map;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class SchoolControllerTest {

    private static final String BODY = """
            {"code":"ABC","name":"Trường ABC","majors":[
              {"code":"IT1","name":"CNTT","combos":["A00"],"method":"THPT","score2024":25.5,"score2025":%s}]}""";

    private final JwtUtil jwt = new JwtUtil("unit-test-secret-unit-test-secret-1234");
    private final SchoolRepository repository = mock(SchoolRepository.class);
    private final MockMvc mvc = MockMvcBuilders.standaloneSetup(new SchoolController(
                    new SchoolService(repository, mock(RetiredSchoolCodeRepository.class)), mock(vn.thithu9plus.school.service.MajorSearchService.class), new AuthSupport(jwt)))
            .setControllerAdvice(new SchoolErrorHandler(), new GlobalExceptionHandler())
            .build();

    private Cookie as(String role) {
        return new Cookie("auth_token", jwt.issue(Map.of("id", 1, "role", role), 60_000));
    }

    private static MockHttpServletRequestBuilder create(String score2025) {
        return post("/api/schools").contentType(MediaType.APPLICATION_JSON).content(BODY.formatted(score2025));
    }

    @Test
    void writing_needsAnAdmin() throws Exception {
        for (var request : List.of(create("26"), delete("/api/schools/1"),
                put("/api/schools/1").contentType(MediaType.APPLICATION_JSON).content(BODY.formatted("26")))) {
            mvc.perform(request).andExpect(status().isUnauthorized());
            mvc.perform(request.cookie(as("USER"))).andExpect(status().isForbidden());
        }
        verifyNoInteractions(repository);
    }

    @Test
    void admin_creates() throws Exception {
        when(repository.saveAndFlush(any(School.class))).thenAnswer(i -> i.getArgument(0));
        mvc.perform(create("26.75").cookie(as("ADMIN")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.code").value("ABC"))
                .andExpect(jsonPath("$.highestScore").value(26.75));
    }

    @Test
    void errorsAreShortAndInVietnamese() throws Exception {
        mvc.perform(create("31").cookie(as("ADMIN")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Ngành dòng 1: điểm 2025 phải từ 0 đến 30 (THPT)"));
        mvc.perform(create("\"abc\"").cookie(as("ADMIN")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("BAD_REQUEST"));
    }

    @Test
    void codeTakenAtTheSameMoment_is409() throws Exception {
        when(repository.saveAndFlush(any(School.class))).thenThrow(new DataIntegrityViolationException("uk_schools_code"));
        mvc.perform(create("26").cookie(as("ADMIN")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("DUPLICATE_CODE"));
    }
}
