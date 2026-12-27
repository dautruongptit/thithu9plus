package vn.thithu9plus.exam.service;

import org.junit.jupiter.api.Test;
import vn.thithu9plus.exam.domain.ExamPaper;
import vn.thithu9plus.exam.migration.PaperBatch;
import vn.thithu9plus.exam.migration.V7__LoadExamPapers;
import vn.thithu9plus.exam.migration.V8__LoadMorePapers;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** The data files must keep to the official shape: 10 points, answers that exist, one right choice. */
class PaperSeedTest {

    @Test
    void everySeededPaperMatchesItsSubjectRules() throws IOException {
        List<PaperBatch.Paper> papers = new ArrayList<>(PaperBatch.read(V7__LoadExamPapers.FILE));
        papers.addAll(PaperBatch.read(V8__LoadMorePapers.FILE));
        assertEquals(23, papers.size());
        assertEquals(23, papers.stream().map(PaperBatch.Paper::id).distinct().count());
        for (PaperBatch.Paper p : papers) {
            assertEquals(10.0, p.questions().stream().mapToDouble(ExamPaper.Question::points).sum(), 1e-9, p.title());
            if (p.year() < 2025) {
                assertOneChoicePart(p);
            } else {
                ExamBlueprint rules = ExamBlueprint.forSubject(p.subjectCode());
                assertEquals(rules.minutes(), p.minutes(), p.title());
                for (String type : List.of("MULTIPLE_CHOICE", "TRUE_FALSE", "SHORT_ANSWER")) {
                    assertEquals(rules.countOf(type), p.questions().stream().filter(q -> q.type().equals(type)).count(), p.title());
                }
            }
            for (ExamPaper.Question q : p.questions()) {
                if (q.type().equals("MULTIPLE_CHOICE")) {
                    assertEquals(4, q.options().size(), q.content());
                    assertEquals(1, q.options().stream().filter(ExamPaper.Option::correct).count(), q.content());
                }
                if (q.type().equals("SHORT_ANSWER")) {
                    // usually one value; the Ministry's key sometimes accepts two
                    assertTrue(!q.answers().isEmpty(), q.content());
                    assertTrue(q.answers().stream().allMatch(a -> a.length() <= 4), q.content()); // 4 boxes on the sheet
                }
            }
        }
    }

    /** Until 2024: multiple choice only, 50 questions in Mathematics and English, 40 in the other subjects. */
    private static void assertOneChoicePart(PaperBatch.Paper p) {
        boolean maths = p.subjectCode().equals("TOAN");
        assertEquals(maths ? 90 : p.subjectCode().equals("ANH") ? 60 : 50, p.minutes(), p.title());
        assertEquals(maths || p.subjectCode().equals("ANH") ? 50 : 40, p.questions().size(), p.title());
        assertTrue(p.questions().stream().allMatch(q -> q.type().equals("MULTIPLE_CHOICE")), p.title());
    }
}
