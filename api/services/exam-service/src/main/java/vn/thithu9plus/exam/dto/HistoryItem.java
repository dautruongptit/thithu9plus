package vn.thithu9plus.exam.dto;

import vn.thithu9plus.exam.client.dto.SubjectInfo;

import java.time.Instant;

/** {@code subject} is null for exams built from topics, or when the subject cannot be looked up. */
public record HistoryItem(
        Long id,
        SubjectInfo subject,
        double score,
        int correctCount,
        int totalQuestions,
        String status,
        Instant startTime,
        Instant submittedAt,
        String title,
        Long paperId
) {
}
