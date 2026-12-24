package vn.thithu9plus.exam.dto;

import jakarta.validation.constraints.NotNull;

import java.util.List;

public record SubmitRequest(
        @NotNull List<AnswerInput> answers
) {
    public record AnswerInput(
            @NotNull Long questionId,
            List<Long> selectedOptionIds,
            List<Long> falseOptionIds,
            String textAnswer
    ) {
    }
}
