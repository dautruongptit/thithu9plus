package vn.thithu9plus.exam.dto;

import jakarta.validation.constraints.Size;

import java.util.List;

public record ReviewAnswerRequest(
        @Size(max = 20) List<Long> selectedOptionIds,
        @Size(max = 20) List<Long> falseOptionIds,
        @Size(max = 500) String textAnswer
) {
}
