package vn.thithu9plus.exam.service;

import org.junit.jupiter.api.Test;
import vn.thithu9plus.exam.domain.OptionSnapshot;
import vn.thithu9plus.exam.domain.SessionQuestion;

import java.util.List;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** Unit tests for per-type grading. */
class ExamServiceTest {

    private SessionQuestion q(String type, List<OptionSnapshot> options, List<String> accepted) {
        SessionQuestion sq = new SessionQuestion();
        sq.setType(type);
        sq.setOptions(options);
        sq.setAcceptedAnswers(accepted);
        return sq;
    }

    private OptionSnapshot opt(long id, boolean correct) {
        return new OptionSnapshot(id, "o" + id, correct, (int) id);
    }

    @Test
    void mcq_fullCorrectOnly() {
        SessionQuestion sq = q("MULTIPLE_CHOICE", List.of(opt(10, true), opt(11, false)), null);
        assertTrue(ExamService.gradeQuestion(sq, Set.of(10L), Set.of(), null).correct());
        assertFalse(ExamService.gradeQuestion(sq, Set.of(11L), Set.of(), null).correct());
        assertFalse(ExamService.gradeQuestion(sq, Set.of(), Set.of(), null).correct()); // unanswered
    }

    @Test
    void trueFalse_perYscoring_officialTable() {
        // ý 1,2 đúng; ý 3,4 sai
        SessionQuestion sq = q("TRUE_FALSE",
                List.of(opt(1, true), opt(2, true), opt(3, false), opt(4, false)), null);
        // tô Đúng {1,2}, tô Sai {3,4} -> cả 4 ý đúng -> ratio 1.0, correct
        var all = ExamService.gradeQuestion(sq, Set.of(1L, 2L), Set.of(3L, 4L), null);
        assertEquals(1.0, all.ratio(), 1e-9);
        assertTrue(all.correct());
        // đúng 3 ý (ý4 để trống) -> 0.5, chưa trọn
        var three = ExamService.gradeQuestion(sq, Set.of(1L, 2L), Set.of(3L), null);
        assertEquals(0.5, three.ratio(), 1e-9);
        assertFalse(three.correct());
        // bỏ trống hết -> 0
        assertEquals(0.0, ExamService.gradeQuestion(sq, Set.of(), Set.of(), null).ratio(), 1e-9);
    }

    @Test
    void shortAnswer_normalizedMatch() {
        SessionQuestion sq = q("SHORT_ANSWER", List.of(), List.of("+6", "6"));
        assertTrue(ExamService.gradeQuestion(sq, Set.of(), Set.of(), "  6 ").correct());
        assertTrue(ExamService.gradeQuestion(sq, Set.of(), Set.of(), "+6").correct());
        assertFalse(ExamService.gradeQuestion(sq, Set.of(), Set.of(), "7").correct());
        assertFalse(ExamService.gradeQuestion(sq, Set.of(), Set.of(), null).correct());
    }

    @Test
    void blueprint_everyOfficialPaperIsWorthTenPoints() {
        for (String code : List.of("TOAN", "VATLI", "HOA", "SINH", "ANH")) {
            assertEquals(10.0, ExamBlueprint.forSubject(code).totalPoints(), 1e-9, code);
        }
        assertEquals(0.5, ExamBlueprint.forSubject("TOAN").pointsOf("SHORT_ANSWER"), 1e-9);
        assertEquals(0.25, ExamBlueprint.forSubject("HOA").pointsOf("SHORT_ANSWER"), 1e-9);
    }

    @Test
    void scaledScore_isWeightedAndRoundedToTwoDecimals() {
        assertEquals(7.25, ExamService.scaledScore(7.25, 10.0), 1e-9);
        assertEquals(5.0, ExamService.scaledScore(1.5, 3.0), 1e-9);
        assertEquals(0.0, ExamService.scaledScore(0, 0), 1e-9);
    }

    @Test
    void shortAnswer_decimalCommaEqualsDot() {
        SessionQuestion sq = q("SHORT_ANSWER", List.of(), List.of("0,1"));
        assertTrue(ExamService.gradeQuestion(sq, Set.of(), Set.of(), "0.1").correct());
    }

    @Test
    void tfRatio_fallsBackToLinearForNonFour() {
        assertEquals(0.5, ExamService.tfRatio(1, 2), 1e-9);
        assertEquals(1.0, ExamService.tfRatio(3, 3), 1e-9);
    }
}
