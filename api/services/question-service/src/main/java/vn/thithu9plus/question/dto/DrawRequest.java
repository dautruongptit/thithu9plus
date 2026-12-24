package vn.thithu9plus.question.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.util.List;

/**
 * Internal request from exam-service to draw random questions.
 * Two modes: per-topic ({@code topics}) OR whole-subject ({@code subjectId}+{@code count}).
 * {@code levels} is optional (empty = any difficulty).
 */
public record DrawRequest(
        List<TopicCount> topics,
        List<Integer> levels,
        Long subjectId,
        Integer count,
        String type
) {
    public record TopicCount(
            @NotNull Long topicId,
            @Min(1) int count
    ) {
    }
}
