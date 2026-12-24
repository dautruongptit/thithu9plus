package vn.thithu9plus.exam.service;

import com.fasterxml.jackson.core.type.TypeReference;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.thithu9plus.common.exception.BusinessException;
import vn.thithu9plus.common.util.Json;
import vn.thithu9plus.exam.client.QuestionClient;
import vn.thithu9plus.exam.client.dto.DrawCommand;
import vn.thithu9plus.exam.client.dto.DrawnQuestion;
import vn.thithu9plus.exam.domain.ExamSession;
import vn.thithu9plus.exam.domain.OptionSnapshot;
import vn.thithu9plus.exam.domain.SessionQuestion;
import vn.thithu9plus.exam.domain.UserAnswer;
import vn.thithu9plus.exam.dto.GenerateRequest;
import vn.thithu9plus.exam.dto.ResultResponse;
import vn.thithu9plus.exam.dto.SessionResponse;
import vn.thithu9plus.exam.dto.SubmitRequest;
import vn.thithu9plus.exam.repository.ExamSessionRepository;
import vn.thithu9plus.exam.repository.SessionQuestionRepository;
import vn.thithu9plus.exam.repository.UserAnswerRepository;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
public class ExamService {

    private static final int DEFAULT_SECONDS_PER_QUESTION = 60;

    private final ExamSessionRepository sessionRepository;
    private final SessionQuestionRepository questionRepository;
    private final UserAnswerRepository answerRepository;
    private final QuestionClient questionClient;

    public ExamService(ExamSessionRepository sessionRepository,
                       SessionQuestionRepository questionRepository,
                       UserAnswerRepository answerRepository,
                       QuestionClient questionClient) {
        this.sessionRepository = sessionRepository;
        this.questionRepository = questionRepository;
        this.answerRepository = answerRepository;
        this.questionClient = questionClient;
    }

    @Transactional
    public SessionResponse generate(long userId, GenerateRequest req) {
        List<Integer> levels = resolveLevels(req);
        boolean hasTopics = req.topics() != null && !req.topics().isEmpty();
        boolean subjectMode = req.subjectId() != null && req.count() != null && req.count() > 0 && !hasTopics;

        DrawCommand command;
        if (subjectMode) {
            command = new DrawCommand(List.of(), levels, req.subjectId(), req.count());
        } else if (hasTopics) {
            List<DrawCommand.TopicCount> topics = req.topics().stream()
                    .map(t -> new DrawCommand.TopicCount(t.topicId(), t.count()))
                    .toList();
            command = new DrawCommand(topics, levels, null, null);
        } else {
            throw new BusinessException(400, "INVALID_CONFIG",
                    "Cần chọn môn (subjectId + count) hoặc danh sách chủ đề");
        }

        List<DrawnQuestion> drawn = questionClient.draw(command);
        if (drawn.isEmpty()) {
            throw new BusinessException(400, "NO_QUESTIONS", "Không bốc được câu hỏi nào cho cấu hình này");
        }

        int total = drawn.size();
        int durationSeconds = req.durationSeconds() != null ? req.durationSeconds() : total * DEFAULT_SECONDS_PER_QUESTION;

        ExamSession session = new ExamSession();
        session.setUserId(userId);
        session.setConfig(Json.mapper().convertValue(req, new TypeReference<Map<String, Object>>() {
        }));
        session.setTotalQuestions(total);
        session.setDurationSeconds(durationSeconds);
        session.setStartTime(Instant.now());
        session.setStatus("IN_PROGRESS");
        ExamSession saved = sessionRepository.save(session);

        for (int i = 0; i < drawn.size(); i++) {
            DrawnQuestion q = drawn.get(i);
            List<OptionSnapshot> snapshot = q.options().stream()
                    .map(o -> new OptionSnapshot(o.id(), o.content(), o.correct(), o.position()))
                    .toList();
            SessionQuestion sq = new SessionQuestion();
            sq.setSessionId(saved.getId());
            sq.setQuestionId(q.id());
            sq.setTopicId(q.topicId());
            sq.setDifficulty(q.difficulty());
            sq.setContent(q.content());
            sq.setExplanation(q.explanation());
            sq.setOptions(snapshot);
            sq.setPosition(i);
            questionRepository.save(sq);
        }

        return getSession(userId, saved.getId());
    }

    @Transactional(readOnly = true)
    public SessionResponse getSession(long userId, long sessionId) {
        ExamSession session = requireOwnedSession(userId, sessionId);
        List<SessionResponse.RoomQuestion> questions = new ArrayList<>();
        for (SessionQuestion sq : questionRepository.findBySessionIdOrderByPosition(sessionId)) {
            List<SessionResponse.RoomOption> options = new ArrayList<>();
            for (OptionSnapshot o : sq.getOptions()) {
                options.add(new SessionResponse.RoomOption(o.id(), o.content(), o.position()));
            }
            questions.add(new SessionResponse.RoomQuestion(sq.getQuestionId(), sq.getTopicId(), sq.getContent(),
                    sq.getDifficulty(), sq.getPosition(), options));
        }
        return new SessionResponse(session.getId(), session.getStartTime(), session.getDurationSeconds(),
                session.getTotalQuestions(), session.getStatus(), questions);
    }

    @Transactional
    public ResultResponse submit(long userId, long sessionId, SubmitRequest req) {
        ExamSession session = requireOwnedSession(userId, sessionId);
        if (!"IN_PROGRESS".equals(session.getStatus())) {
            throw new BusinessException(409, "ALREADY_FINALIZED", "Bài thi đã nộp hoặc đã hết hạn");
        }

        List<SessionQuestion> stored = questionRepository.findBySessionIdOrderByPosition(sessionId);
        Map<Long, Set<Long>> correctByQuestion = new HashMap<>();
        for (SessionQuestion sq : stored) {
            Set<Long> correct = new HashSet<>();
            for (OptionSnapshot o : sq.getOptions()) {
                if (o.correct()) {
                    correct.add(o.id());
                }
            }
            correctByQuestion.put(sq.getQuestionId(), correct);
        }

        Map<Long, Set<Long>> selectedByQuestion = new HashMap<>();
        if (req.answers() != null) {
            for (SubmitRequest.AnswerInput a : req.answers()) {
                List<Long> selected = a.selectedOptionIds() == null ? List.of() : a.selectedOptionIds();
                selectedByQuestion.put(a.questionId(), new HashSet<>(selected));
                UserAnswer answer = new UserAnswer();
                answer.setSessionId(sessionId);
                answer.setQuestionId(a.questionId());
                answer.setSelectedOptionIds(selected);
                answerRepository.save(answer);
            }
        }

        int total = stored.size();
        int correctCount = countCorrect(correctByQuestion, selectedByQuestion);
        double score = total > 0 ? Math.round(correctCount * 1000.0 / total) / 100.0 : 0.0;

        int updated = sessionRepository.markSubmitted(sessionId, score, correctCount, Instant.now());
        if (updated == 0) {
            throw new BusinessException(409, "ALREADY_FINALIZED", "Bài thi đã được nộp");
        }
        return result(userId, sessionId);
    }

    @Transactional(readOnly = true)
    public ResultResponse result(long userId, long sessionId) {
        ExamSession session = requireOwnedSession(userId, sessionId);
        if ("IN_PROGRESS".equals(session.getStatus())) {
            throw new BusinessException(409, "NOT_SUBMITTED", "Bài thi chưa nộp");
        }

        Map<Long, List<Long>> selectedByQuestion = new HashMap<>();
        for (UserAnswer a : answerRepository.findBySessionId(sessionId)) {
            selectedByQuestion.put(a.getQuestionId(),
                    a.getSelectedOptionIds() == null ? List.of() : a.getSelectedOptionIds());
        }

        List<ResultResponse.ResultQuestion> questions = new ArrayList<>();
        for (SessionQuestion sq : questionRepository.findBySessionIdOrderByPosition(sessionId)) {
            List<ResultResponse.ResultOption> options = new ArrayList<>();
            Set<Long> correctIds = new HashSet<>();
            for (OptionSnapshot o : sq.getOptions()) {
                options.add(new ResultResponse.ResultOption(o.id(), o.content(), o.correct(), o.position()));
                if (o.correct()) {
                    correctIds.add(o.id());
                }
            }
            List<Long> selected = selectedByQuestion.getOrDefault(sq.getQuestionId(), List.of());
            boolean correct = correctIds.equals(new HashSet<>(selected));
            questions.add(new ResultResponse.ResultQuestion(sq.getQuestionId(), sq.getContent(), sq.getExplanation(),
                    sq.getPosition(), options, selected, correct));
        }

        return new ResultResponse(session.getId(),
                session.getScore() == null ? 0.0 : session.getScore(),
                session.getCorrectCount() == null ? 0 : session.getCorrectCount(),
                session.getTotalQuestions(), session.getDurationSeconds(), session.getStartTime(),
                session.getSubmittedAt(), session.getStatus(), questions);
    }

    private ExamSession requireOwnedSession(long userId, long sessionId) {
        ExamSession session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new BusinessException(404, "SESSION_NOT_FOUND", "Không tìm thấy phiên thi"));
        if (session.getUserId() == null || session.getUserId() != userId) {
            throw new BusinessException(403, "FORBIDDEN", "Không có quyền truy cập phiên thi này");
        }
        return session;
    }

    private static List<Integer> resolveLevels(GenerateRequest req) {
        if (req.levels() != null && !req.levels().isEmpty()) {
            return req.levels();
        }
        if (req.level() != null) {
            return List.of(req.level());
        }
        return null;
    }

    /** Grades by comparing the SET of selected option ids to the SET of correct ids. */
    static int countCorrect(Map<Long, Set<Long>> correctByQuestion, Map<Long, Set<Long>> selectedByQuestion) {
        int count = 0;
        for (Map.Entry<Long, Set<Long>> e : correctByQuestion.entrySet()) {
            Set<Long> selected = selectedByQuestion.getOrDefault(e.getKey(), Set.of());
            if (e.getValue().equals(selected)) {
                count++;
            }
        }
        return count;
    }
}
