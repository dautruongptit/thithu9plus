package vn.thithu9plus.exam.dto;

import java.util.List;

/** Questions to do again. Correct answers are left out: they come back after answering. */
public record ReviewResponse(int total, List<ReviewQuestion> questions) {

    public record ReviewQuestion(Long questionId, String topic, String type, String content, long wrongCount,
                                 List<SessionResponse.RoomOption> options) {
    }
}
