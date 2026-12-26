package vn.thithu9plus.school.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.thithu9plus.common.exception.BusinessException;
import vn.thithu9plus.school.domain.RetiredSchoolCode;
import vn.thithu9plus.school.domain.School;
import vn.thithu9plus.school.domain.SchoolMajor;
import vn.thithu9plus.school.dto.MajorRequest;
import vn.thithu9plus.school.dto.MajorResponse;
import vn.thithu9plus.school.dto.SchoolDetailResponse;
import vn.thithu9plus.school.dto.SchoolRequest;
import vn.thithu9plus.school.dto.SchoolResponse;
import vn.thithu9plus.school.repository.RetiredSchoolCodeRepository;
import vn.thithu9plus.school.repository.SchoolRepository;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class SchoolService {

    private final SchoolRepository repository;
    private final RetiredSchoolCodeRepository retiredCodes;

    public SchoolService(SchoolRepository repository, RetiredSchoolCodeRepository retiredCodes) {
        this.repository = repository;
        this.retiredCodes = retiredCodes;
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
                .orElseThrow(SchoolService::notFound);
    }

    @Transactional(readOnly = true)
    public SchoolDetailResponse getByCode(String code) {
        return repository.findByCode(code)
                .map(SchoolService::toDetail)
                .orElseThrow(SchoolService::notFound);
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
        SchoolRequest clean = SchoolValidator.check(req);
        requireFreeCode(clean.code(), null);
        // Flush here so a code taken a moment ago still surfaces as 409 (see SchoolErrorHandler).
        return toResponse(repository.saveAndFlush(apply(new School(), clean)));
    }

    @Transactional
    public SchoolResponse update(long id, SchoolRequest req) {
        SchoolRequest clean = SchoolValidator.check(req);
        School school = repository.findById(id).orElseThrow(SchoolService::notFound);
        requireFreeCode(clean.code(), id);
        String oldCode = school.getCode();
        apply(school, clean);
        if (!oldCode.equalsIgnoreCase(clean.code())) {
            retiredCodes.save(new RetiredSchoolCode(oldCode));
        }
        return toResponse(repository.saveAndFlush(school));
    }

    @Transactional
    public void delete(long id) {
        School school = repository.findById(id).orElseThrow(SchoolService::notFound);
        repository.delete(school);
        retiredCodes.save(new RetiredSchoolCode(school.getCode()));
    }

    /** @param ownId the school being edited, or null when creating */
    private void requireFreeCode(String code, Long ownId) {
        repository.findByCode(code).filter(s -> !s.getId().equals(ownId)).ifPresent(s -> {
            throw new BusinessException(409, "DUPLICATE_CODE", "Mã trường " + code + " đã dùng cho " + s.getName());
        });
    }

    private static BusinessException notFound() {
        return new BusinessException(404, "SCHOOL_NOT_FOUND", "Không tìm thấy trường");
    }

    private static School apply(School school, SchoolRequest req) {
        school.setCode(req.code());
        school.setName(req.name());
        school.setType(req.type());
        school.setRegion(req.region());
        school.setAddress(req.address());
        school.setWebsite(req.website());
        school.setScores(req.scores());
        school.setTuition(req.tuition());
        school.setEmploymentRate(req.employmentRate());
        school.setRating(req.rating());
        school.setReview(req.review());
        school.setDescription(req.description());
        if (req.majors() != null) {
            applyMajors(school, req.majors());
        }
        return school;
    }

    /**
     * Matches rows by (code, method) and edits them in place. Clearing the list and adding
     * new rows would break the unique key, because Hibernate inserts before it deletes.
     */
    private static void applyMajors(School school, List<MajorRequest> rows) {
        Map<String, SchoolMajor> current = new HashMap<>();
        for (SchoolMajor m : school.getMajors()) {
            current.put(majorKey(m.getCode(), m.getMethod()), m);
        }
        List<SchoolMajor> kept = new ArrayList<>();
        for (int i = 0; i < rows.size(); i++) {
            MajorRequest row = rows.get(i);
            SchoolMajor major = current.get(majorKey(row.code(), row.method()));
            if (major == null) {
                major = new SchoolMajor();
                major.setCode(row.code());
                major.setMethod(row.method());
                school.addMajor(major);
            }
            major.setName(row.name());
            major.setCombos(row.combos().isEmpty() ? null : String.join(",", row.combos()));
            major.setScore2024(row.score2024());
            major.setScore2025(row.score2025());
            major.setScore2026(row.score2026());
            major.setPosition(i);
            kept.add(major);
        }
        school.getMajors().removeIf(m -> kept.stream().noneMatch(k -> k == m));
    }

    private static String majorKey(String code, String method) {
        return code.toUpperCase(Locale.ROOT) + "|" + method.toUpperCase(Locale.ROOT);
    }

    private static String blankToNull(String s) {
        return (s == null || s.isBlank()) ? null : s;
    }

    /* ---------- mapping ---------- */

    static List<String> splitCombos(String combos) {
        if (combos == null || combos.isBlank()) {
            return List.of();
        }
        List<String> out = new ArrayList<>();
        for (String part : combos.split(",")) {
            String t = part.trim();
            if (!t.isEmpty()) {
                out.add(t);
            }
        }
        return out;
    }

    /**
     * Majors used for the headline stats (highest/popular 2025). THPT and TSA
     * scores live on different scales (≈30 vs ≈100), so headline figures use
     * THPT only; TSA shows in its own tab. Falls back to all majors if a school
     * has no THPT rows.
     */
    private static List<SchoolMajor> primaryMajors(List<SchoolMajor> majors) {
        List<SchoolMajor> thpt = majors.stream()
                .filter(m -> "THPT".equalsIgnoreCase(m.getMethod()))
                .toList();
        return thpt.isEmpty() ? majors : thpt;
    }

    private static List<String> topCombos(List<SchoolMajor> majors) {
        LinkedHashSet<String> set = new LinkedHashSet<>();
        for (SchoolMajor m : majors) {
            set.addAll(splitCombos(m.getCombos()));
        }
        return set.stream().limit(5).toList();
    }

    private static BigDecimal maxScore2025(List<SchoolMajor> majors) {
        return majors.stream()
                .map(SchoolMajor::getScore2025)
                .filter(s -> s != null)
                .max(Comparator.naturalOrder())
                .orElse(null);
    }

    private static MajorResponse toMajor(SchoolMajor m) {
        BigDecimal delta = (m.getScore2024() != null && m.getScore2025() != null)
                ? m.getScore2025().subtract(m.getScore2024())
                : null;
        return new MajorResponse(m.getCode(), m.getName(), splitCombos(m.getCombos()),
                m.getMethod(), m.getScore2024(), m.getScore2025(), delta,
                m.getScore2023(), m.getFloorScore(), m.getQuota(), MajorGroups.of(m.getName()), m.getScore2026());
    }

    /** Sorted here because {@code @OrderBy} only applies on load, not after an edit. */
    private static List<SchoolMajor> orderedMajors(School s) {
        return s.getMajors() == null ? List.of() : s.getMajors().stream()
                .sorted(Comparator.comparingInt(SchoolMajor::getPosition))
                .toList();
    }

    static SchoolResponse toResponse(School s) {
        List<SchoolMajor> majors = orderedMajors(s);
        SchoolMajor hi = majors.isEmpty() ? null : majors.get(0);
        return new SchoolResponse(
                s.getId(), s.getCode(), s.getName(), s.getType(), s.getRegion(),
                s.getAddress(), s.getWebsite(),
                s.getScores() == null ? List.of() : s.getScores(),
                s.getTuition(), s.getEmploymentRate(), s.getRating(), s.getReview(), s.getDescription(),
                hi == null ? null : hi.getName(),
                hi == null ? null : hi.getScore2025(),
                hi == null ? null : hi.getMethod(),
                hi == null ? List.of() : splitCombos(hi.getCombos()),
                maxScore2025(primaryMajors(majors)),
                topCombos(majors),
                majors.size());
    }

    static SchoolDetailResponse toDetail(School s) {
        List<SchoolMajor> majors = orderedMajors(s);
        // Headline stats over THPT only (TSA is a different scale, shown in its own tab).
        List<BigDecimal> primary2025 = primaryMajors(majors).stream()
                .map(SchoolMajor::getScore2025)
                .filter(x -> x != null)
                .toList();
        BigDecimal popularMin = primary2025.stream().min(Comparator.naturalOrder()).orElse(null);
        BigDecimal popularMax = primary2025.stream().max(Comparator.naturalOrder()).orElse(null);
        return new SchoolDetailResponse(
                s.getId(), s.getCode(), s.getName(), s.getType(), s.getRegion(),
                s.getAddress(), s.getWebsite(),
                s.getScores() == null ? List.of() : s.getScores(),
                s.getTuition(), s.getEmploymentRate(), s.getRating(), s.getReview(), s.getDescription(),
                maxScore2025(primaryMajors(majors)), popularMin, popularMax, topCombos(majors),
                majors.stream().map(SchoolService::toMajor).toList());
    }
}
