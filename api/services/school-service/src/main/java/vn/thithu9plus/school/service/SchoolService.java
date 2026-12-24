package vn.thithu9plus.school.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.thithu9plus.common.exception.BusinessException;
import vn.thithu9plus.school.domain.School;
import vn.thithu9plus.school.dto.SchoolRequest;
import vn.thithu9plus.school.dto.SchoolResponse;
import vn.thithu9plus.school.repository.SchoolRepository;

import java.util.List;

@Service
public class SchoolService {

    private final SchoolRepository repository;

    public SchoolService(SchoolRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<SchoolResponse> list(String region, String keyword) {
        return repository.search(blankToNull(region), blankToNull(keyword))
                .stream()
                .map(SchoolService::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public SchoolResponse get(long id) {
        return repository.findById(id)
                .map(SchoolService::toResponse)
                .orElseThrow(() -> new BusinessException(404, "SCHOOL_NOT_FOUND", "Không tìm thấy trường"));
    }

    @Transactional(readOnly = true)
    public List<SchoolResponse> compare(List<Long> ids) {
        if (ids == null || ids.isEmpty()) {
            throw new BusinessException(400, "NO_IDS", "Chưa chọn trường để so sánh");
        }
        if (ids.size() > 3) {
            throw new BusinessException(400, "TOO_MANY", "So sánh tối đa 3 trường");
        }
        return repository.findByIdInOrderById(ids)
                .stream()
                .map(SchoolService::toResponse)
                .toList();
    }

    @Transactional
    public SchoolResponse create(SchoolRequest req) {
        School school = apply(new School(), req);
        return toResponse(repository.save(school));
    }

    @Transactional
    public SchoolResponse update(long id, SchoolRequest req) {
        School school = repository.findById(id)
                .orElseThrow(() -> new BusinessException(404, "SCHOOL_NOT_FOUND", "Không tìm thấy trường"));
        apply(school, req);
        return toResponse(repository.save(school));
    }

    @Transactional
    public void delete(long id) {
        if (!repository.existsById(id)) {
            throw new BusinessException(404, "SCHOOL_NOT_FOUND", "Không tìm thấy trường");
        }
        repository.deleteById(id);
    }

    private static School apply(School school, SchoolRequest req) {
        school.setCode(req.code());
        school.setName(req.name());
        school.setRegion(req.region());
        school.setScores(req.scores());
        school.setTuition(req.tuition());
        school.setEmploymentRate(req.employmentRate());
        school.setRating(req.rating());
        school.setReview(req.review());
        school.setDescription(req.description());
        return school;
    }

    private static String blankToNull(String s) {
        return (s == null || s.isBlank()) ? null : s;
    }

    private static SchoolResponse toResponse(School s) {
        return new SchoolResponse(
                s.getId(),
                s.getCode(),
                s.getName(),
                s.getRegion(),
                s.getScores() == null ? List.of() : s.getScores(),
                s.getTuition(),
                s.getEmploymentRate(),
                s.getRating(),
                s.getReview(),
                s.getDescription());
    }
}
