package vn.thithu9plus.school.web;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import vn.thithu9plus.school.auth.AuthSupport;
import vn.thithu9plus.school.dto.SchoolDetailResponse;
import vn.thithu9plus.school.dto.SchoolRequest;
import vn.thithu9plus.school.dto.SchoolResponse;
import vn.thithu9plus.school.service.MajorSearchService;
import vn.thithu9plus.school.service.SchoolService;
import vn.thithu9plus.school.dto.AdmissionsResponse;
import vn.thithu9plus.school.dto.MajorSearchResponse;

import java.util.List;

@RestController
@RequestMapping("/api/schools")
public class SchoolController {

    private static final String ACCESS_COOKIE = "auth_token";

    private final SchoolService schoolService;
    private final AuthSupport authSupport;
    private final MajorSearchService majorSearch;

    public SchoolController(SchoolService schoolService, MajorSearchService majorSearch, AuthSupport authSupport) {
        this.majorSearch = majorSearch;
        this.schoolService = schoolService;
        this.authSupport = authSupport;
    }

    @GetMapping
    public List<SchoolResponse> list(@RequestParam(name = "region", required = false) String region,
                                     @RequestParam(name = "q", required = false) String keyword) {
        return schoolService.list(region, keyword);
    }

    /** The benchmark lookup, school by school. {@code schools} limits it to those codes (the reader's saved ones). */
    @GetMapping("/majors")
    public MajorSearchResponse majors(MajorSearchService.Filter filter,
                                      @RequestParam(name = "sort", required = false) String sort,
                                      @RequestParam(name = "page", defaultValue = "1") int page,
                                      @RequestParam(name = "size", defaultValue = "5") int size) {
        return majorSearch.search(filter, sort, page, size);
    }

    @GetMapping("/compare")
    public List<SchoolResponse> compare(@RequestParam("ids") List<Long> ids) {
        return schoolService.compare(ids);
    }

    @GetMapping("/code/{code}")
    public SchoolDetailResponse getByCode(@PathVariable String code) {
        return schoolService.getByCode(code);
    }

    /** Everything published for a school; {@code /code/{code}} stays the form an admin edits. */
    @GetMapping("/code/{code}/admissions")
    public AdmissionsResponse admissions(@PathVariable String code) {
        return majorSearch.school(code);
    }

    @GetMapping("/{id}")
    public SchoolResponse get(@PathVariable long id) {
        return schoolService.get(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public SchoolResponse create(@RequestBody SchoolRequest req,
                                 @CookieValue(name = ACCESS_COOKIE, required = false) String token) {
        authSupport.requireAdmin(token);
        return schoolService.create(req);
    }

    @PutMapping("/{id}")
    public SchoolResponse update(@PathVariable long id,
                                 @RequestBody SchoolRequest req,
                                 @CookieValue(name = ACCESS_COOKIE, required = false) String token) {
        authSupport.requireAdmin(token);
        return schoolService.update(id, req);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable long id,
                                       @CookieValue(name = ACCESS_COOKIE, required = false) String token) {
        authSupport.requireAdmin(token);
        schoolService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
