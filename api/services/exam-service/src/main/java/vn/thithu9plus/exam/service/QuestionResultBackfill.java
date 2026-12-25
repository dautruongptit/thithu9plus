package vn.thithu9plus.exam.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import vn.thithu9plus.exam.repository.ExamSessionRepository;

import java.util.List;

/** Marks the questions of papers handed in before per-question results were stored. */
@Component
public class QuestionResultBackfill implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(QuestionResultBackfill.class);

    private final ExamSessionRepository sessionRepository;
    private final ExamService examService;

    public QuestionResultBackfill(ExamSessionRepository sessionRepository, ExamService examService) {
        this.sessionRepository = sessionRepository;
        this.examService = examService;
    }

    /** One transaction per paper, and a paper that cannot be marked does not stop the service from starting. */
    @Override
    public void run(ApplicationArguments args) {
        List<Long> ids = sessionRepository.findUnmarkedIds();
        int done = 0;
        for (Long id : ids) {
            try {
                examService.storeQuestionResults(id);
                done++;
            } catch (RuntimeException e) {
                log.error("Could not store question results of exam session {}", id, e);
            }
        }
        if (!ids.isEmpty()) {
            log.info("Stored question results of {}/{} earlier paper(s)", done, ids.size());
        }
    }
}
