package vn.thithu9plus.exam.service;

import org.junit.jupiter.api.Test;
import vn.thithu9plus.exam.domain.ExamPaper;
import vn.thithu9plus.exam.migration.PaperBatch;
import vn.thithu9plus.exam.migration.V7__LoadExamPapers;

import java.io.IOException;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** The data file must keep to the official shape: 10 points, answers that exist, one right choice. */
class PaperSeedTest {

    @Test
    void everySeededPaperMatchesItsSubjectRules() throws IOException {
        List<PaperBatch.Paper> papers = PaperBatch.read(V7__LoadExamPapers.FILE);
        assertEquals(7, papers.size());
        assertEquals(7, papers.stream().map(PaperBatch.Paper::id).distinct().count());
        for (PaperBatch.Paper p : papers) {
            ExamBlueprint rules = ExamBlueprint.forSubject(p.subjectCode());
            assertEquals(rules.minutes(), p.minutes(), p.title());
            assertEquals(10.0, p.questions().stream().mapToDouble(ExamPaper.Question::points).sum(), 1e-9, p.title());
            for (String type : List.of("MULTIPLE_CHOICE", "TRUE_FALSE", "SHORT_ANSWER")) {
                assertEquals(rules.countOf(type), p.questions().stream().filter(q -> q.type().equals(type)).count(), p.title());
            }
            for (ExamPaper.Question q : p.questions()) {
                if (q.type().equals("MULTIPLE_CHOICE")) {
                    assertEquals(4, q.options().size(), q.content());
                    assertEquals(1, q.options().stream().filter(ExamPaper.Option::correct).count(), q.content());
                }
                if (q.type().equals("SHORT_ANSWER")) {
                    assertEquals(1, q.answers().size(), q.content());
                    assertTrue(q.answers().get(0).length() <= 4, q.content()); // the answer sheet has 4 boxes
                }
            }
        }
    }
}
