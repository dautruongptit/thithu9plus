package vn.thithu9plus.exam.client.dto;

import java.util.List;

/**
 * Payload sent to question-service {@code POST /internal/questions/draw}.
 * Field names must match question-service's DrawRequest JSON.
 */
public record DrawCommand(List<TopicCount> topics, List<Integer> levels, Long subjectId, Integer count, String type) {

    public record TopicCount(Long topicId, int count) {
    }
}
