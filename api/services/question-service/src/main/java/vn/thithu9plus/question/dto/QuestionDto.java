package vn.thithu9plus.question.dto;

import java.util.List;

public record QuestionDto(
        Long id,
        Long topicId,
        String type,
        String content,
        int difficulty,
        String explanation,
        List<String> acceptedAnswers,
        List<OptionDto> options
) {
}
