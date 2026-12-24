package vn.thithu9plus.question.service;

import org.junit.jupiter.api.Test;
import vn.thithu9plus.common.exception.BusinessException;
import vn.thithu9plus.question.dto.DrawRequest;
import vn.thithu9plus.question.dto.QuestionDto;
import vn.thithu9plus.question.repository.QuestionRepository;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Pure unit tests for {@link QuestionService} (mocked repository, no DB).
 */
class QuestionServiceTest {

    private final QuestionRepository repository = mock(QuestionRepository.class);
    private final QuestionService service = new QuestionService(repository);

    private QuestionDto q(long id, long topicId) {
        return new QuestionDto(id, topicId, "content " + id, 1, null, List.of());
    }

    @Test
    void draw_aggregatesAcrossTopics_andSkipsNonPositiveCount() {
        when(repository.drawFromTopic(eq(10L), any(), eq(2))).thenReturn(List.of(q(1, 10), q(2, 10)));
        when(repository.drawFromTopic(eq(20L), any(), eq(1))).thenReturn(List.of(q(3, 20)));

        DrawRequest req = new DrawRequest(
                List.of(
                        new DrawRequest.TopicCount(10L, 2),
                        new DrawRequest.TopicCount(20L, 1),
                        new DrawRequest.TopicCount(30L, 0) // skipped
                ),
                List.of(1, 2, 3));

        List<QuestionDto> result = service.draw(req);

        assertEquals(3, result.size());
        verify(repository).drawFromTopic(eq(10L), any(), eq(2));
        verify(repository).drawFromTopic(eq(20L), any(), eq(1));
        // topic 30 with count 0 must not be queried
    }

    @Test
    void question_notFound_throws404() {
        when(repository.findById(999L)).thenReturn(Optional.empty());

        BusinessException ex = assertThrows(BusinessException.class, () -> service.question(999L));
        assertEquals(404, ex.getStatus());
    }
}
