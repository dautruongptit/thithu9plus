package vn.thithu9plus.exam.service;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Limit;
import org.springframework.stereotype.Service;
import vn.thithu9plus.common.exception.BusinessException;
import vn.thithu9plus.exam.client.QuestionClient;
import vn.thithu9plus.exam.client.dto.SubjectInfo;
import vn.thithu9plus.exam.client.dto.TopicInfo;
import vn.thithu9plus.exam.domain.ExamSession;
import vn.thithu9plus.exam.domain.ReviewAnswer;
import vn.thithu9plus.exam.domain.SessionQuestion;
import vn.thithu9plus.exam.dto.ProgressResponse;
import vn.thithu9plus.exam.dto.ProgressResponse.PaperScore;
import vn.thithu9plus.exam.dto.ProgressResponse.SubjectProgress;
import vn.thithu9plus.exam.dto.ProgressResponse.TopicProgress;
import vn.thithu9plus.exam.dto.ResultResponse;
import vn.thithu9plus.exam.dto.ReviewAnswerRequest;
import vn.thithu9plus.exam.dto.ReviewResponse;
import vn.thithu9plus.exam.dto.SessionResponse;
import vn.thithu9plus.exam.repository.ExamSessionRepository;
import vn.thithu9plus.exam.repository.ReviewAnswerRepository;
import vn.thithu9plus.exam.repository.SessionQuestionRepository;
import vn.thithu9plus.exam.repository.SessionQuestionRepository.MarkedQuestion;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * What a student can learn from papers already handed in: progress per subject and topic,
 * and the questions to do again. A question needs reviewing when its latest exam answer was
 * wrong or missing and it has not been answered correctly in a review since.
 * Not transactional, so no database connection is held while waiting for question-service.
 */
@Service
public class ReviewService {

    /** {@code sessionQuestionId}: the latest copy of the question. */
    private record WrongQuestion(Long sessionQuestionId, Long topicId, long wrongCount) {
    }

    static final int ROUND = 20;
    private static final int SCORES_SHOWN = 10;

    private final ExamSessionRepository sessionRepository;
    private final SessionQuestionRepository questionRepository;
    private final ReviewAnswerRepository reviewRepository;
    private final QuestionClient questionClient;

    public ReviewService(ExamSessionRepository sessionRepository, SessionQuestionRepository questionRepository,
                         ReviewAnswerRepository reviewRepository, QuestionClient questionClient) {
        this.sessionRepository = sessionRepository;
        this.questionRepository = questionRepository;
        this.reviewRepository = reviewRepository;
        this.questionClient = questionClient;
    }

    public ProgressResponse progress(long userId) {
        List<ExamSession> papers = sessionRepository.findCountedPapers(userId);
        if (papers.isEmpty()) {
            return new ProgressResponse(0, List.of());
        }
        List<MarkedQuestion> marked = questionRepository.findMarked(userId);
        Map<Long, List<MarkedQuestion>> markedByTopic = marked.stream().collect(Collectors.groupingBy(MarkedQuestion::getTopicId));
        List<WrongQuestion> wrong = stillWrong(userId, marked);
        Map<Long, TopicInfo> topics = topicsById();

        List<SubjectProgress> subjects = new ArrayList<>();
        for (SubjectInfo subject : questionClient.subjects()) {
            List<PaperScore> scores = papers.stream()
                    .filter(p -> Objects.equals(ExamHistoryService.subjectId(p), subject.id()))
                    .map(p -> new PaperScore(p.getId(), p.getScore() == null ? 0.0 : p.getScore(), p.getSubmittedAt()))
                    .toList();
            List<TopicProgress> byTopic = markedByTopic.entrySet().stream()
                    .filter(t -> belongsTo(topics, t.getKey(), subject.id()))
                    .map(t -> new TopicProgress(t.getKey(), topics.get(t.getKey()).name(),
                            (int) t.getValue().stream().filter(MarkedQuestion::getCorrect).count(), t.getValue().size()))
                    .sorted(Comparator.comparingDouble((TopicProgress t) -> (double) t.correct() / t.total())
                            .thenComparing(TopicProgress::total, Comparator.reverseOrder()))
                    .toList();
            if (scores.isEmpty() && byTopic.isEmpty()) {
                continue;
            }
            int toReview = (int) wrong.stream().filter(w -> belongsTo(topics, w.topicId(), subject.id())).count();
            subjects.add(new SubjectProgress(subject, scores.size(),
                    scores.isEmpty() ? null : round(scores.stream().mapToDouble(PaperScore::score).average().orElse(0)),
                    scores.isEmpty() ? null : scores.stream().mapToDouble(PaperScore::score).max().orElse(0),
                    scores.subList(Math.max(0, scores.size() - SCORES_SHOWN), scores.size()), toReview, byTopic));
        }
        return new ProgressResponse(papers.size(), subjects);
    }

    /** The next round of one subject: the most often missed first, then the ones waiting longest. */
    public ReviewResponse toReview(long userId, long subjectId) {
        List<WrongQuestion> wrong = stillWrong(userId, questionRepository.findMarked(userId));
        if (wrong.isEmpty()) {
            return new ReviewResponse(0, List.of());
        }
        Map<Long, TopicInfo> topics = topicsById();
        List<WrongQuestion> mine = wrong.stream()
                .filter(w -> belongsTo(topics, w.topicId(), subjectId))
                .sorted(Comparator.comparing(WrongQuestion::wrongCount).reversed()
                        .thenComparing(WrongQuestion::sessionQuestionId))
                .toList();
        List<WrongQuestion> round = mine.subList(0, Math.min(ROUND, mine.size()));
        Map<Long, SessionQuestion> byId = questionRepository
                .findAllById(round.stream().map(WrongQuestion::sessionQuestionId).toList()).stream()
                .collect(Collectors.toMap(SessionQuestion::getId, Function.identity()));
        return new ReviewResponse(mine.size(), round.stream().map(w -> {
            SessionQuestion q = byId.get(w.sessionQuestionId());
            return new ReviewResponse.ReviewQuestion(q.getQuestionId(), topics.get(w.topicId()).name(), q.getType(),
                    q.getContent(), w.wrongCount(), q.getOptions().stream()
                    .map(o -> new SessionResponse.RoomOption(o.id(), o.content(), o.position())).toList());
        }).toList());
    }

    /** Marks one answer. Only questions from the student's own handed-in papers, because the reply has the solution. */
    public ResultResponse.ResultQuestion answer(long userId, long questionId, ReviewAnswerRequest req) {
        SessionQuestion question = questionRepository.findSeen(userId, questionId, Limit.of(1)).stream().findFirst()
                .orElseThrow(() -> new BusinessException(404, "QUESTION_NOT_FOUND", "Không tìm thấy câu hỏi trong các bài bạn đã nộp"));
        ResultResponse.ResultQuestion result = ExamService.mark(question,
                req.selectedOptionIds(), req.falseOptionIds(), req.textAnswer());
        Instant now = Instant.now();
        if (reviewRepository.update(userId, questionId, result.correct(), now) == 0) {
            try {
                reviewRepository.save(new ReviewAnswer(userId, questionId, result.correct(), now));
            } catch (DataIntegrityViolationException e) { // the same answer from another tab got there first
                reviewRepository.update(userId, questionId, result.correct(), now);
            }
        }
        return result;
    }

    private List<WrongQuestion> stillWrong(long userId, List<MarkedQuestion> marked) {
        Map<Long, Instant> learned = reviewRepository.findByUserIdAndCorrectTrue(userId).stream()
                .collect(Collectors.toMap(ReviewAnswer::getQuestionId, ReviewAnswer::getAnsweredAt));
        List<WrongQuestion> wrong = new ArrayList<>();
        marked.stream().collect(Collectors.groupingBy(MarkedQuestion::getQuestionId)).forEach((questionId, answers) -> {
            MarkedQuestion latest = answers.get(answers.size() - 1); // oldest first
            Instant learnedAt = learned.get(questionId);
            if (!latest.getCorrect() && (learnedAt == null || learnedAt.isBefore(latest.getSubmittedAt()))) {
                wrong.add(new WrongQuestion(latest.getId(), latest.getTopicId(),
                        answers.stream().filter(a -> !a.getCorrect()).count()));
            }
        });
        return wrong;
    }

    private Map<Long, TopicInfo> topicsById() {
        Map<Long, TopicInfo> topics = questionClient.topics().stream()
                .collect(Collectors.toMap(TopicInfo::id, Function.identity()));
        // Questions of fixed papers carry the negative subject id as their topic.
        for (SubjectInfo s : questionClient.subjects()) {
            topics.put(-s.id(), new TopicInfo(-s.id(), s.id(), "PAPER", "Đề luyện tập"));
        }
        return topics;
    }

    private static boolean belongsTo(Map<Long, TopicInfo> topics, Long topicId, Long subjectId) {
        TopicInfo topic = topics.get(topicId);
        return topic != null && Objects.equals(topic.subjectId(), subjectId);
    }

    private static double round(double score) {
        return Math.round(score * 100.0) / 100.0;
    }
}
