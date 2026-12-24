package vn.thithu9plus.school.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.thithu9plus.common.exception.BusinessException;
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
        return repository.list(region, keyword);
    }

    @Transactional(readOnly = true)
    public SchoolResponse get(long id) {
        return repository.findById(id)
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
        return repository.findByIds(ids);
    }

    @Transactional
    public SchoolResponse create(SchoolRequest req) {
        long id = repository.insert(req);
        return get(id);
    }

    @Transactional
    public SchoolResponse update(long id, SchoolRequest req) {
        if (repository.update(id, req) == 0) {
            throw new BusinessException(404, "SCHOOL_NOT_FOUND", "Không tìm thấy trường");
        }
        return get(id);
    }

    @Transactional
    public void delete(long id) {
        if (repository.delete(id) == 0) {
            throw new BusinessException(404, "SCHOOL_NOT_FOUND", "Không tìm thấy trường");
        }
    }
}
