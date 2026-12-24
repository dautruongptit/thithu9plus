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
        ExamBlueprint blueprint = null;
        List<DrawnQuestion> drawn = new ArrayList<>();
        if (hasTopics) {
            List<DrawCommand.TopicCount> topics = req.topics().stream()
                    .map(t -> new DrawCommand.TopicCount(t.topicId(), t.count()))
                    .toList();
            drawn.addAll(questionClient.draw(new DrawCommand(topics, levels, null, null, null)));
        } else if (req.subjectId() != null) {
            // Official paper: Phần I, II, III in order, sized by the subject's rules.
            blueprint = ExamBlueprint.forSubject(questionClient.subjectCode(req.subjectId()));
            if (blueprint == null) {
                throw new BusinessException(400, "UNSUPPORTED_SUBJECT", "Môn này chưa mở thi thử");
            }
            for (String type : List.of("MULTIPLE_CHOICE", "TRUE_FALSE", "SHORT_ANSWER")) {
                int count = blueprint.countOf(type);
                if (count > 0) {
                    drawn.addAll(questionClient.draw(
                            new DrawCommand(List.of(), levels, req.subjectId(), count, type)));
                }
            }
        } else {
            throw new BusinessException(400, "INVALID_CONFIG", "Cần chọn môn thi hoặc danh sách chủ đề");
        }
        if (drawn.isEmpty()) {
            throw new BusinessException(400, "NO_QUESTIONS", "Không bốc được câu hỏi nào cho cấu hình này");
        }

        int total = drawn.size();
        int durationSeconds = blueprint != null ? blueprint.minutes() * 60
                : req.durationSeconds() != null ? req.durationSeconds() : total * DEFAULT_SECONDS_PER_QUESTION;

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
            sq.setType(q.type() == null ? "MULTIPLE_CHOICE" : q.type());
            sq.setTopicId(q.topicId());
            sq.setDifficulty(q.difficulty());
            sq.setContent(q.content());
            sq.setExplanation(q.explanation());
            sq.setOptions(snapshot);
            sq.setAcceptedAnswers(q.acceptedAnswers());
            sq.setPoints(blueprint == null ? 1.0 : blueprint.pointsOf(sq.getType()));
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
            questions.add(new SessionResponse.RoomQuestion(sq.getQuestionId(), sq.getTopicId(), sq.getType(),
                    sq.getContent(), sq.getDifficulty(), sq.getPosition(), options));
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

        Map<Long, SubmitRequest.AnswerInput> byQuestion = new HashMap<>();
        if (req.answers() != null) {
            for (SubmitRequest.AnswerInput a : req.answers()) {
                byQuestion.put(a.questionId(), a);
                UserAnswer answer = new UserAnswer();
                answer.setSessionId(sessionId);
                answer.setQuestionId(a.questionId());
                answer.setSelectedOptionIds(a.selectedOptionIds() == null ? List.of() : a.selectedOptionIds());
                answer.setFalseOptionIds(a.falseOptionIds() == null ? List.of() : a.falseOptionIds());
                answer.setTextAnswer(a.textAnswer());
                answerRepository.save(answer);
            }
        }

        int total = stored.size();
        double earned = 0.0;
        double possible = 0.0;
        int correctCount = 0;
        for (SessionQuestion sq : stored) {
            SubmitRequest.AnswerInput a = byQuestion.get(sq.getQuestionId());
            Graded g = gradeQuestion(sq,
                    a == null || a.selectedOptionIds() == null ? Set.of() : new HashSet<>(a.selectedOptionIds()),
                    a == null || a.falseOptionIds() == null ? Set.of() : new HashSet<>(a.falseOptionIds()),
                    a == null ? null : a.textAnswer());
            earned += g.ratio() * sq.getPoints();
            possible += sq.getPoints();
            if (g.correct()) {
                correctCount++;
            }
        }
        double score = scaledScore(earned, possible);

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

        Map<Long, UserAnswer> ansByQuestion = new HashMap<>();
        for (UserAnswer a : answerRepository.findBySessionId(sessionId)) {
            ansByQuestion.put(a.getQuestionId(), a);
        }

        List<ResultResponse.ResultQuestion> questions = new ArrayList<>();
        for (SessionQuestion sq : questionRepository.findBySessionIdOrderByPosition(sessionId)) {
            List<ResultResponse.ResultOption> options = new ArrayList<>();
            for (OptionSnapshot o : sq.getOptions()) {
                options.add(new ResultResponse.ResultOption(o.id(), o.content(), o.correct(), o.position()));
            }
            UserAnswer a = ansByQuestion.get(sq.getQuestionId());
            List<Long> selected = a == null || a.getSelectedOptionIds() == null ? List.of() : a.getSelectedOptionIds();
            List<Long> falseIds = a == null || a.getFalseOptionIds() == null ? List.of() : a.getFalseOptionIds();
            String text = a == null ? null : a.getTextAnswer();
            List<String> accepted = sq.getAcceptedAnswers() == null ? List.of() : sq.getAcceptedAnswers();
            Graded g = gradeQuestion(sq, new HashSet<>(selected), new HashSet<>(falseIds), text);
            questions.add(new ResultResponse.ResultQuestion(sq.getQuestionId(), sq.getType(), sq.getContent(),
                    sq.getExplanation(), sq.getPosition(), options, accepted, selected, falseIds, text,
                    g.ratio(), sq.getPoints(), g.correct()));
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

    /** Per-question grade: ratio in [0,1] of the question's points, and whether fully correct. */
    record Graded(double ratio, boolean correct) {
    }

    /**
     * Grades one question by type.
     * MULTIPLE_CHOICE: all-or-nothing (selected set == correct set).
     * TRUE_FALSE: per-ý correct when the student's mark (Đúng∈selected / Sai∈falseSet) matches
     *   option.correct; an unmarked ý is wrong. Ratio from {@link #tfRatio}.
     * SHORT_ANSWER: normalized text ∈ accepted answers.
     */
    static Graded gradeQuestion(SessionQuestion sq, Set<Long> selected, Set<Long> falseSet, String text) {
        String type = sq.getType() == null ? "MULTIPLE_CHOICE" : sq.getType();
        List<OptionSnapshot> opts = sq.getOptions() == null ? List.of() : sq.getOptions();
        switch (type) {
            case "TRUE_FALSE" -> {
                int n = opts.size();
                if (n == 0) {
                    return new Graded(0.0, false);
                }
                int correctYs = 0;
                for (OptionSnapshot o : opts) {
                    boolean markedTrue = selected.contains(o.id());
                    boolean markedFalse = falseSet.contains(o.id());
                    if ((markedTrue || markedFalse) && (markedTrue == o.correct())) {
                        correctYs++;
                    }
                }
                return new Graded(tfRatio(correctYs, n), correctYs == n);
            }
            case "SHORT_ANSWER" -> {
                List<String> accepted = sq.getAcceptedAnswers() == null ? List.of() : sq.getAcceptedAnswers();
                String norm = normalizeAnswer(text);
                boolean ok = !norm.isEmpty() && accepted.stream().anyMatch(ac -> normalizeAnswer(ac).equals(norm));
                return new Graded(ok ? 1.0 : 0.0, ok);
            }
            default -> {
                Set<Long> correct = new HashSet<>();
                for (OptionSnapshot o : opts) {
                    if (o.correct()) {
                        correct.add(o.id());
                    }
                }
                boolean ok = !correct.isEmpty() && correct.equals(selected);
                return new Graded(ok ? 1.0 : 0.0, ok);
            }
        }
    }

    /** Score out of 10, two decimals. A full official paper is already worth 10 points. */
    static double scaledScore(double earned, double possible) {
        return possible > 0 ? Math.round(earned / possible * 1000.0) / 100.0 : 0.0;
    }

    /** True/False points per câu: official 4-ý biểu điểm, else linear partial credit. */
    static double tfRatio(int correctYs, int n) {
        if (n == 4) {
            return switch (correctYs) {
                case 1 -> 0.1;
                case 2 -> 0.25;
                case 3 -> 0.5;
                case 4 -> 1.0;
                default -> 0.0;
            };
        }
        return n > 0 ? (double) correctYs / n : 0.0;
    }

    static String normalizeAnswer(String s) {
        if (s == null) {
            return "";
        }
        String t = s.trim().toLowerCase().replaceAll("\\s+", " ");
        // Vietnamese decimal comma: "0,1" and "0.1" are the same answer.
        return t.matches("[+-]?\\d+,\\d+") ? t.replace(',', '.') : t;
    }
}
