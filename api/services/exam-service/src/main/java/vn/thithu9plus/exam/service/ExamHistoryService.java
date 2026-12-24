package vn.thithu9plus.exam.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.thithu9plus.exam.dto.HistoryItem;
import vn.thithu9plus.exam.repository.ExamRepository;

import java.util.List;

@Service
public class ExamHistoryService {

    private final ExamRepository repository;

    public ExamHistoryService(ExamRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<HistoryItem> history(long userId) {
        return repository.history(userId).stream()
                .map(r -> new HistoryItem(
                        r.id(),
                        r.score() == null ? 0.0 : r.score(),
                        r.correctCount() == null ? 0 : r.correctCount(),
                        r.totalQuestions(),
                        r.status(),
                        r.startTime(),
                        r.submittedAt()))
                .toList();
    }
}
