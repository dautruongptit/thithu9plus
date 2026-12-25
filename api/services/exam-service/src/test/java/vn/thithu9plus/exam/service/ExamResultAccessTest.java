package vn.thithu9plus.exam.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import vn.thithu9plus.common.exception.BusinessException;
import vn.thithu9plus.exam.client.QuestionClient;
import vn.thithu9plus.exam.domain.ExamSession;
import vn.thithu9plus.exam.repository.ExamSessionRepository;
import vn.thithu9plus.exam.repository.SessionQuestionRepository;
import vn.thithu9plus.exam.repository.UserAnswerRepository;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/** Results contain the answers, so who may open them (and when) matters. */
class ExamResultAccessTest {

    private final ExamSessionRepository sessions = mock(ExamSessionRepository.class);
    private final ExamService service = new ExamService(sessions, mock(SessionQuestionRepository.class),
            mock(UserAnswerRepository.class), mock(QuestionClient.class));
    private final ExamSession session = new ExamSession();

    @BeforeEach
    void setUp() {
        session.setId(5L);
        session.setUserId(1L);
        session.setStatus("SUBMITTED");
        when(sessions.findById(5L)).thenReturn(Optional.of(session));
    }

    private int statusFor(long userId, long sessionId) {
        return assertThrows(BusinessException.class, () -> service.result(userId, sessionId)).getStatus();
    }

    @Test
    void onlyTheOwnerSeesAResult() {
        assertEquals(5L, service.result(1L, 5L).id());
        assertEquals(403, statusFor(2L, 5L));
        assertEquals(404, statusFor(1L, 6L));
    }

    @Test
    void answersStayHidden_whileTheExamIsRunning() {
        session.setStatus("IN_PROGRESS");
        assertEquals(409, statusFor(1L, 5L));
    }
}
