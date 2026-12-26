package vn.thithu9plus.exam.service;

import com.fasterxml.jackson.core.type.TypeReference;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import vn.thithu9plus.common.util.Json;
import vn.thithu9plus.exam.domain.ExamPaper;
import vn.thithu9plus.exam.repository.ExamPaperRepository;

import java.io.IOException;
import java.io.InputStream;
import java.util.List;

/** Adds the demo papers that are not in the table yet; existing rows are left as they are. */
@Component
public class PaperSeeder implements ApplicationRunner {

    record Seed(long id, String title, String subjectCode, int year, String type, String level, String source,
                int attempts, int minutes, List<ExamPaper.Question> questions) {
    }

    private final ExamPaperRepository repository;

    public PaperSeeder(ExamPaperRepository repository) {
        this.repository = repository;
    }

    static List<Seed> read() throws IOException {
        try (InputStream in = new ClassPathResource("data/exam-papers.json").getInputStream()) {
            return Json.mapper().readValue(in, new TypeReference<List<Seed>>() {
            });
        }
    }

    @Override
    public void run(ApplicationArguments args) throws IOException {
        for (Seed s : read()) {
            if (!repository.existsById(s.id())) {
                repository.save(new ExamPaper(s.id(), s.title(), s.subjectCode(), s.year(), s.type(), s.level(),
                        s.source(), s.attempts(), s.minutes(), s.questions()));
            }
        }
    }
}
