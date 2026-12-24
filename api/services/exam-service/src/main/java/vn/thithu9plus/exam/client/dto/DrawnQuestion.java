package vn.thithu9plus.exam.client.dto;

import java.util.List;

/** Mirror of question-service's QuestionDto (deserialized from its JSON response). */
public record DrawnQuestion(
        Long id,
        Long topicId,
        String content,
        int difficulty,
        String explanation,
        List<DrawnOption> options
) {
    public record DrawnOption(Long id, String content, boolean correct, int position) {
    }
}
