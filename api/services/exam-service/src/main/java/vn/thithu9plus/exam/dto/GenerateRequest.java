package vn.thithu9plus.exam.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.util.List;

/**
 * Create-exam request. {@code durationSeconds} is the whole-paper clock (optional,
 * bounded 60..36000). {@code levels} optional (difficulty filter).
 */
public record GenerateRequest(
        Long subjectId,
        @NotEmpty List<TopicCount> topics,
        Integer level,
        List<Integer> levels,
        @Min(60) Integer durationSeconds
) {
    public record TopicCount(
            @NotNull Long topicId,
            @Min(1) int count
    ) {
    }
}
