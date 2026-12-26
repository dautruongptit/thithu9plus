package vn.thithu9plus.exam.service;

import org.junit.jupiter.api.Test;
import vn.thithu9plus.exam.domain.ExamPaper;

import java.io.IOException;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;

/** The seed file must keep to the official shape: 10 points, answers that exist, one right choice. */
class PaperSeedTest {

    @Test
    void everySeededPaperMatchesItsSubjectRules() throws IOException {
        List<PaperSeeder.Seed> papers = PaperSeeder.read();
        assertEquals(40, papers.size());
        for (PaperSeeder.Seed p : papers) {
            ExamBlueprint rules = ExamBlueprint.forSubject(p.subjectCode());
            assertEquals(rules.minutes(), p.minutes(), p.title());
            assertEquals(10.0, p.questions().stream().mapToDouble(ExamPaper.Question::points).sum(), 1e-9, p.title());
            for (ExamPaper.Question q : p.questions()) {
                if (q.type().equals("MULTIPLE_CHOICE")) {
                    assertEquals(1, q.options().stream().filter(ExamPaper.Option::correct).count(), q.content());
                }
                if (q.type().equals("SHORT_ANSWER")) {
                    assertEquals(1, q.answers().size(), q.content());
                }
            }
        }
    }
}
