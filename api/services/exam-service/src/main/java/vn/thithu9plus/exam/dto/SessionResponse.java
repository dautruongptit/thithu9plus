package vn.thithu9plus.exam.dto;

import java.time.Instant;
import java.util.List;

/** Exam-room view: questions WITHOUT correctness (answers must not leak). */
public record SessionResponse(
        Long id,
        Instant startTime,
        int durationSeconds,
        int totalQuestions,
        String status,
        List<RoomQuestion> questions
) {
    public record RoomQuestion(
            Long questionId,
            Long topicId,
            String type,
            String content,
            int difficulty,
            int position,
            List<RoomOption> options
    ) {
    }

    public record RoomOption(Long id, String content, int position) {
    }
}
