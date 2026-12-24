package vn.thithu9plus.question.dto;

import java.util.List;

public record QuestionDto(
        Long id,
        Long topicId,
        String content,
        int difficulty,
        String explanation,
        List<OptionDto> options
) {
}
