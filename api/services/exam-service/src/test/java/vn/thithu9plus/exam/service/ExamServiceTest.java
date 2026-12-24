package vn.thithu9plus.exam.service;

import org.junit.jupiter.api.Test;

import java.util.Map;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;

/**
 * Unit tests for the set-based grading logic.
 */
class ExamServiceTest {

    @Test
    void countCorrect_singleAndMultiSelect() {
        Map<Long, Set<Long>> correct = Map.of(
                1L, Set.of(10L),            // single correct
                2L, Set.of(20L, 21L),       // multi correct
                3L, Set.of(30L)
        );
        Map<Long, Set<Long>> selected = Map.of(
                1L, Set.of(10L),            // correct
                2L, Set.of(21L, 20L),       // correct (order-independent set)
                3L, Set.of(31L)             // wrong
        );

        assertEquals(2, ExamService.countCorrect(correct, selected));
    }

    @Test
    void countCorrect_partialMultiSelectIsWrong() {
        Map<Long, Set<Long>> correct = Map.of(1L, Set.of(10L, 11L));
        Map<Long, Set<Long>> selected = Map.of(1L, Set.of(10L)); // missing 11 -> wrong

        assertEquals(0, ExamService.countCorrect(correct, selected));
    }

    @Test
    void countCorrect_unansweredIsWrong() {
        Map<Long, Set<Long>> correct = Map.of(1L, Set.of(10L), 2L, Set.of(20L));
        Map<Long, Set<Long>> selected = Map.of(1L, Set.of(10L)); // q2 unanswered

        assertEquals(1, ExamService.countCorrect(correct, selected));
    }
}
