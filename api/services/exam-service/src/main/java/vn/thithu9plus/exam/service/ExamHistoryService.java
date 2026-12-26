package vn.thithu9plus.exam.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import vn.thithu9plus.common.exception.BusinessException;
import vn.thithu9plus.exam.client.QuestionClient;
import vn.thithu9plus.exam.client.dto.SubjectInfo;
import vn.thithu9plus.exam.domain.ExamSession;
import vn.thithu9plus.exam.dto.HistoryItem;
import vn.thithu9plus.exam.repository.ExamSessionRepository;

import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class ExamHistoryService {

    private static final Logger log = LoggerFactory.getLogger(ExamHistoryService.class);

    private final ExamSessionRepository sessionRepository;
    private final QuestionClient questionClient;

    public ExamHistoryService(ExamSessionRepository sessionRepository, QuestionClient questionClient) {
        this.sessionRepository = sessionRepository;
        this.questionClient = questionClient;
    }

    /**
     * Newest first. One query for the sessions and at most one call for all subject names,
     * however long the list is. Not transactional, so no database connection is held
     * while waiting for question-service.
     */
    public List<HistoryItem> history(long userId) {
        List<ExamSession> sessions = sessionRepository.findByUserIdOrderByIdDesc(userId);
        Map<Long, SubjectInfo> subjects = sessions.stream().anyMatch(s -> subjectId(s) != null)
                ? subjectsById() : Map.of();
        return sessions.stream().map(s -> map(s, subjects)).toList();
    }

    /** The history is still useful without subject names, so a failed lookup is not an error. */
    private Map<Long, SubjectInfo> subjectsById() {
        try {
            return questionClient.subjects().stream()
                    .collect(Collectors.toMap(SubjectInfo::id, Function.identity()));
        } catch (BusinessException e) {
            log.warn("Exam history without subject names: {}", e.getMessage());
            return Map.of();
        }
    }

    /** The subject chosen when the paper was created; absent when it was built from topics. */
    static Long subjectId(ExamSession s) {
        return s.getConfig() != null && s.getConfig().get("subjectId") instanceof Number n ? n.longValue() : null;
    }

    private static HistoryItem map(ExamSession s, Map<Long, SubjectInfo> subjects) {
        Long subjectId = subjectId(s);
        return new HistoryItem(
                s.getId(),
                subjectId == null ? null : subjects.get(subjectId),
                s.getScore() == null ? 0.0 : s.getScore(),
                s.getCorrectCount() == null ? 0 : s.getCorrectCount(),
                s.getTotalQuestions(),
                s.getStatus(),
                s.getStartTime(),
                s.getSubmittedAt(),
                s.getTitle(),
                s.getPaperId());
    }
}
