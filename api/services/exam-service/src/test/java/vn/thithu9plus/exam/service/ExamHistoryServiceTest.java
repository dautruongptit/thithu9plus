package vn.thithu9plus.exam.service;

import org.junit.jupiter.api.Test;
import vn.thithu9plus.common.exception.BusinessException;
import vn.thithu9plus.exam.client.QuestionClient;
import vn.thithu9plus.exam.client.dto.SubjectInfo;
import vn.thithu9plus.exam.domain.ExamSession;
import vn.thithu9plus.exam.dto.HistoryItem;
import vn.thithu9plus.exam.repository.ExamSessionRepository;

import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.verifyNoMoreInteractions;
import static org.mockito.Mockito.when;

class ExamHistoryServiceTest {

    private final ExamSessionRepository repository = mock(ExamSessionRepository.class);
    private final QuestionClient questions = mock(QuestionClient.class);
    private final ExamHistoryService service = new ExamHistoryService(repository, questions);

    private static ExamSession session(long id, String status, Map<String, Object> config) {
        ExamSession s = new ExamSession();
        s.setId(id);
        s.setStatus(status);
        s.setConfig(config);
        s.setTotalQuestions(22);
        s.setStartTime(Instant.EPOCH.plusSeconds(id));
        return s;
    }

    private List<HistoryItem> historyOf(ExamSession... sessions) {
        when(repository.findByUserIdOrderByIdDesc(7L)).thenReturn(Arrays.asList(sessions));
        return service.history(7L);
    }

    @Test
    void namesTheSubject_withOneQueryAndOneLookupForTheWholeList() {
        when(questions.subjects()).thenReturn(List.of(new SubjectInfo(1L, "TOAN", "Toán"), new SubjectInfo(2L, "VATLI", "Vật lí")));
        // JSON numbers come back from the database as Integer.
        List<HistoryItem> items = historyOf(session(3, "IN_PROGRESS", Map.of("subjectId", 2)),
                session(2, "EXPIRED", Map.of("subjectId", 1)), session(1, "SUBMITTED", Map.of("subjectId", 1L)));

        assertEquals(List.of(3L, 2L, 1L), items.stream().map(HistoryItem::id).toList(), "repository order is kept");
        assertEquals(List.of("Vật lí", "Toán", "Toán"), items.stream().map(i -> i.subject().name()).toList());
        verify(repository, times(1)).findByUserIdOrderByIdDesc(7L);
        verifyNoMoreInteractions(repository);
        verify(questions, times(1)).subjects();
    }

    @Test
    void subjectIsNull_forTopicPapersOldRowsAndRemovedSubjects() {
        when(questions.subjects()).thenReturn(List.of(new SubjectInfo(1L, "TOAN", "Toán")));
        List<HistoryItem> items = historyOf(session(3, "SUBMITTED", Map.of("subjectId", 99)),
                session(2, "SUBMITTED", Map.of("topics", List.of())), session(1, "SUBMITTED", null));
        items.forEach(i -> assertNull(i.subject()));
    }

    @Test
    void listStillLoads_whenQuestionServiceIsDown() {
        when(questions.subjects()).thenThrow(new BusinessException(502, "QUESTION_SERVICE_UNAVAILABLE", "x"));
        List<HistoryItem> items = historyOf(session(1, "SUBMITTED", Map.of("subjectId", 1)));
        assertEquals(1, items.size());
        assertNull(items.get(0).subject());
    }

    @Test
    void emptyHistory_makesNoCall() {
        assertTrue(historyOf().isEmpty());
        verifyNoInteractions(questions);
    }
}
