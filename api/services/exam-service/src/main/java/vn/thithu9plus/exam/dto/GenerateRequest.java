package vn.thithu9plus.exam.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.util.List;

/**
 * Create-exam request. Two modes: whole-subject ({@code subjectId}+{@code count},
 * draws across the subject) or per-topic ({@code topics}). {@code durationSeconds}
 * is the whole-paper clock (optional). {@code levels} optional (difficulty filter).
 */
public record GenerateRequest(
        Long subjectId,
        List<TopicCount> topics,
        Integer level,
        List<Integer> levels,
        @Min(1) Integer count,
        @Min(60) Integer durationSeconds
) {
    public record TopicCount(
            @NotNull Long topicId,
            @Min(1) int count
    ) {
    }
}
