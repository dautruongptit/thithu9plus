package vn.thithu9plus.exam.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.thithu9plus.exam.domain.ExamSession;
import vn.thithu9plus.exam.dto.HistoryItem;
import vn.thithu9plus.exam.repository.ExamSessionRepository;

import java.util.List;

@Service
public class ExamHistoryService {

    private final ExamSessionRepository sessionRepository;

    public ExamHistoryService(ExamSessionRepository sessionRepository) {
        this.sessionRepository = sessionRepository;
    }

    @Transactional(readOnly = true)
    public List<HistoryItem> history(long userId) {
        return sessionRepository.findByUserIdOrderByIdDesc(userId).stream()
                .map(ExamHistoryService::map)
                .toList();
    }

    private static HistoryItem map(ExamSession s) {
        return new HistoryItem(
                s.getId(),
                s.getScore() == null ? 0.0 : s.getScore(),
                s.getCorrectCount() == null ? 0 : s.getCorrectCount(),
                s.getTotalQuestions(),
                s.getStatus(),
                s.getStartTime(),
                s.getSubmittedAt());
    }
}
