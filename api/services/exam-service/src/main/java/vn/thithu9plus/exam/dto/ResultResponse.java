package vn.thithu9plus.exam.dto;

import java.time.Instant;
import java.util.List;

/** Result view: includes correct answers + explanation for review. */
public record ResultResponse(
        Long id,
        double score,
        int correctCount,
        int totalQuestions,
        int durationSeconds,
        Instant startTime,
        Instant submittedAt,
        String status,
        List<ResultQuestion> questions,
        String title,
        Long paperId,
        Long subjectId
) {
    public record ResultQuestion(
            Long questionId,
            String type,
            String content,
            String explanation,
            int position,
            List<ResultOption> options,
            List<String> acceptedAnswers,
            List<Long> selectedOptionIds,
            List<Long> falseOptionIds,
            String textAnswer,
            double pointsRatio,
            double points,
            boolean correct,
            Long topicId,
            int difficulty
    ) {
    }

    public record ResultOption(Long id, String content, boolean correct, int position) {
    }
}
