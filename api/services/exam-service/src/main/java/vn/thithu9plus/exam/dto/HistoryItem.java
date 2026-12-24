package vn.thithu9plus.exam.dto;

import java.time.Instant;

public record HistoryItem(
        Long id,
        double score,
        int correctCount,
        int totalQuestions,
        String status,
        Instant startTime,
        Instant submittedAt
) {
}
