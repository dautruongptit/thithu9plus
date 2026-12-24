package vn.thithu9plus.exam.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.thithu9plus.common.exception.BusinessException;
import vn.thithu9plus.common.util.Json;
import vn.thithu9plus.exam.client.QuestionClient;
import vn.thithu9plus.exam.client.dto.DrawCommand;
import vn.thithu9plus.exam.client.dto.DrawnQuestion;
import vn.thithu9plus.exam.dto.GenerateRequest;
import vn.thithu9plus.exam.dto.ResultResponse;
import vn.thithu9plus.exam.dto.SessionResponse;
import vn.thithu9plus.exam.dto.SubmitRequest;
import vn.thithu9plus.exam.repository.ExamRepository;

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

    private final ExamRepository repository;
    private final QuestionClient questionClient;

    public ExamService(ExamRepository repository, QuestionClient questionClient) {
        this.repository = repository;
        this.questionClient = questionClient;
    }

    /** Snapshot of an option stored in session_questions.options_json. */
    public record OptionSnapshot(Long id, String content, boolean correct, int position) {
    }

    @Transactional
    public SessionResponse generate(long userId, GenerateRequest req) {
        List<Integer> levels = resolveLevels(req);
        List<DrawCommand.TopicCount> topics = req.topics().stream()
                .map(t -> new DrawCommand.TopicCount(t.topicId(), t.count()))
                .toList();

        List<DrawnQuestion> drawn = questionClient.draw(new DrawCommand(topics, levels));
        if (drawn.isEmpty()) {
            throw new BusinessException(400, "NO_QUESTIONS", "Không bốc được câu hỏi nào cho cấu hình này");
        }

        int total = drawn.size();
        int durationSeconds = req.durationSeconds() != null ? req.durationSeconds() : total * DEFAULT_SECONDS_PER_QUESTION;
        Instant startTime = Instant.now();

        long sessionId = repository.insertSession(userId, Json.stringify(req), total, durationSeconds, startTime);

        for (int i = 0; i < drawn.size(); i++) {
            DrawnQuestion q = drawn.get(i);
            List<OptionSnapshot> snapshot = q.options().stream()
                    .map(o -> new OptionSnapshot(o.id(), o.content(), o.correct(), o.position()))
                    .toList();
            repository.insertSessionQuestion(sessionId, q.id(), q.topicId(), q.difficulty(),
                    q.content(), q.explanation(), Json.stringify(snapshot), i);
        }

        return getSession(userId, sessionId);
    }

    @Transactional(readOnly = true)
    public SessionResponse getSession(long userId, long sessionId) {
        ExamRepository.SessionRow row = requireOwnedSession(userId, sessionId);
        List<SessionResponse.RoomQuestion> questions = new ArrayList<>();
        for (ExamRepository.StoredQuestion sq : repository.findQuestions(sessionId)) {
            List<SessionResponse.RoomOption> options = new ArrayList<>();
            for (OptionSnapshot o : parseOptions(sq.optionsJson())) {
                options.add(new SessionResponse.RoomOption(o.id(), o.content(), o.position()));
            }
            questions.add(new SessionResponse.RoomQuestion(sq.questionId(), sq.topicId(), sq.content(),
                    sq.difficulty(), sq.position(), options));
        }
        return new SessionResponse(row.id(), row.startTime(), row.durationSeconds(),
                row.totalQuestions(), row.status(), questions);
    }

    @Transactional
    public ResultResponse submit(long userId, long sessionId, SubmitRequest req) {
        ExamRepository.SessionRow row = requireOwnedSession(userId, sessionId);
        if (!"IN_PROGRESS".equals(row.status())) {
            throw new BusinessException(409, "ALREADY_FINALIZED", "Bài thi đã nộp hoặc đã hết hạn");
        }

        List<ExamRepository.StoredQuestion> stored = repository.findQuestions(sessionId);
        Map<Long, Set<Long>> correctByQuestion = new HashMap<>();
        for (ExamRepository.StoredQuestion sq : stored) {
            Set<Long> correct = new HashSet<>();
            for (OptionSnapshot o : parseOptions(sq.optionsJson())) {
                if (o.correct()) {
                    correct.add(o.id());
                }
            }
            correctByQuestion.put(sq.questionId(), correct);
        }

        Map<Long, Set<Long>> selectedByQuestion = new HashMap<>();
        if (req.answers() != null) {
            for (SubmitRequest.AnswerInput a : req.answers()) {
                Set<Long> selected = a.selectedOptionIds() == null ? Set.of() : new HashSet<>(a.selectedOptionIds());
                selectedByQuestion.put(a.questionId(), selected);
                repository.insertAnswer(sessionId, a.questionId(), Json.stringify(a.selectedOptionIds()));
            }
        }

        int total = stored.size();
        int correctCount = countCorrect(correctByQuestion, selectedByQuestion);
        double score = total > 0 ? Math.round(correctCount * 1000.0 / total) / 100.0 : 0.0;

        int updated = repository.markSubmitted(sessionId, score, correctCount, Instant.now());
        if (updated == 0) {
            throw new BusinessException(409, "ALREADY_FINALIZED", "Bài thi đã được nộp");
        }
        return result(userId, sessionId);
    }

    @Transactional(readOnly = true)
    public ResultResponse result(long userId, long sessionId) {
        ExamRepository.SessionRow row = requireOwnedSession(userId, sessionId);
        if ("IN_PROGRESS".equals(row.status())) {
            throw new BusinessException(409, "NOT_SUBMITTED", "Bài thi chưa nộp");
        }

        Map<Long, List<Long>> selectedByQuestion = new HashMap<>();
        for (ExamRepository.StoredAnswer a : repository.findAnswers(sessionId)) {
            Long[] ids = Json.parse(a.selectedJson() == null ? "[]" : a.selectedJson(), Long[].class);
            selectedByQuestion.put(a.questionId(), List.of(ids));
        }

        List<ResultResponse.ResultQuestion> questions = new ArrayList<>();
        for (ExamRepository.StoredQuestion sq : repository.findQuestions(sessionId)) {
            List<OptionSnapshot> snapshot = parseOptions(sq.optionsJson());
            List<ResultResponse.ResultOption> options = new ArrayList<>();
            Set<Long> correctIds = new HashSet<>();
            for (OptionSnapshot o : snapshot) {
                options.add(new ResultResponse.ResultOption(o.id(), o.content(), o.correct(), o.position()));
                if (o.correct()) {
                    correctIds.add(o.id());
                }
            }
            List<Long> selected = selectedByQuestion.getOrDefault(sq.questionId(), List.of());
            boolean correct = correctIds.equals(new HashSet<>(selected));
            questions.add(new ResultResponse.ResultQuestion(sq.questionId(), sq.content(), sq.explanation(),
                    sq.position(), options, selected, correct));
        }

        return new ResultResponse(row.id(),
                row.score() == null ? 0.0 : row.score(),
                row.correctCount() == null ? 0 : row.correctCount(),
                row.totalQuestions(), row.durationSeconds(), row.startTime(), row.submittedAt(),
                row.status(), questions);
    }

    // --- helpers ---

    private ExamRepository.SessionRow requireOwnedSession(long userId, long sessionId) {
        ExamRepository.SessionRow row = repository.findSession(sessionId)
                .orElseThrow(() -> new BusinessException(404, "SESSION_NOT_FOUND", "Không tìm thấy phiên thi"));
        if (row.userId() != userId) {
            throw new BusinessException(403, "FORBIDDEN", "Không có quyền truy cập phiên thi này");
        }
        return row;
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

    private static List<OptionSnapshot> parseOptions(String json) {
        if (json == null || json.isBlank()) {
            return List.of();
        }
        return List.of(Json.parse(json, OptionSnapshot[].class));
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
