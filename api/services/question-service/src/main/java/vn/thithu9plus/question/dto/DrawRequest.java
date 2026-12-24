package vn.thithu9plus.question.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.util.List;

/**
 * Internal request from exam-service to draw random questions.
 * {@code levels} is optional (empty = any difficulty).
 */
public record DrawRequest(
        @NotNull List<TopicCount> topics,
        List<Integer> levels
) {
    public record TopicCount(
            @NotNull Long topicId,
            @Min(1) int count
    ) {
    }
}
