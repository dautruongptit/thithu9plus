package vn.thithu9plus.question.service;

import org.junit.jupiter.api.Test;
import vn.thithu9plus.common.exception.BusinessException;
import vn.thithu9plus.question.domain.Question;
import vn.thithu9plus.question.dto.DrawRequest;
import vn.thithu9plus.question.dto.QuestionDto;
import vn.thithu9plus.question.repository.QuestionRepository;
import vn.thithu9plus.question.repository.SubjectRepository;
import vn.thithu9plus.question.repository.TopicRepository;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Pure unit tests for {@link QuestionService} (mocked repositories, no DB).
 */
class QuestionServiceTest {

    private final SubjectRepository subjectRepository = mock(SubjectRepository.class);
    private final TopicRepository topicRepository = mock(TopicRepository.class);
    private final QuestionRepository questionRepository = mock(QuestionRepository.class);
    private final QuestionService service =
            new QuestionService(subjectRepository, topicRepository, questionRepository);

    private Question q(long id, long topicId) {
        Question x = new Question();
        x.setId(id);
        x.setTopicId(topicId);
        x.setContent("content " + id);
        x.setDifficulty(1);
        return x;
    }

    @Test
    void draw_aggregatesAcrossTopics_andSkipsNonPositiveCount() {
        List<Integer> levels = List.of(1, 2, 3);
        when(questionRepository.drawByLevels(eq(10L), eq(levels), eq(2))).thenReturn(List.of(q(1, 10), q(2, 10)));
        when(questionRepository.drawByLevels(eq(20L), eq(levels), eq(1))).thenReturn(List.of(q(3, 20)));

        DrawRequest req = new DrawRequest(
                List.of(
                        new DrawRequest.TopicCount(10L, 2),
                        new DrawRequest.TopicCount(20L, 1),
                        new DrawRequest.TopicCount(30L, 0) // skipped
                ),
                levels, null, null, null);

        List<QuestionDto> result = service.draw(req);

        assertEquals(3, result.size());
        verify(questionRepository).drawByLevels(eq(10L), eq(levels), eq(2));
        verify(questionRepository).drawByLevels(eq(20L), eq(levels), eq(1));
    }

    @Test
    void draw_subjectMode_drawsAcrossSubject() {
        when(questionRepository.drawBySubject(eq(2L), eq(18))).thenReturn(List.of(q(1, 10), q(2, 11)));
        DrawRequest req = new DrawRequest(null, null, 2L, 18, null);

        List<QuestionDto> result = service.draw(req);

        assertEquals(2, result.size());
        verify(questionRepository).drawBySubject(eq(2L), eq(18));
    }

    @Test
    void question_notFound_throws404() {
        when(questionRepository.findById(999L)).thenReturn(Optional.empty());

        BusinessException ex = assertThrows(BusinessException.class, () -> service.question(999L));
        assertEquals(404, ex.getStatus());
    }
}
