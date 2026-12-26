package vn.thithu9plus.exam.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;
import vn.thithu9plus.common.exception.BusinessException;
import vn.thithu9plus.exam.client.QuestionClient;
import vn.thithu9plus.exam.client.dto.SubjectInfo;
import vn.thithu9plus.exam.domain.ExamPaper;
import vn.thithu9plus.exam.domain.ExamSession;
import vn.thithu9plus.exam.domain.OptionSnapshot;
import vn.thithu9plus.exam.domain.SessionQuestion;
import vn.thithu9plus.exam.dto.PaperSummary;
import vn.thithu9plus.exam.dto.SessionResponse;
import vn.thithu9plus.exam.repository.ExamPaperRepository;
import vn.thithu9plus.exam.repository.ExamSessionRepository;
import vn.thithu9plus.exam.repository.SessionQuestionRepository;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/** Fixed papers: listing them, and starting one as an ordinary exam session. */
@Service
public class PaperService {

    private static final List<String> LEVELS = List.of("Cơ bản", "Trung bình", "Nâng cao");

    private final ExamPaperRepository paperRepository;
    private final ExamSessionRepository sessionRepository;
    private final SessionQuestionRepository questionRepository;
    private final QuestionClient questionClient;
    private final ExamService examService;
    private final TransactionTemplate transaction;

    public PaperService(ExamPaperRepository paperRepository, ExamSessionRepository sessionRepository,
                        SessionQuestionRepository questionRepository, QuestionClient questionClient,
                        ExamService examService, TransactionTemplate transaction) {
        this.paperRepository = paperRepository;
        this.sessionRepository = sessionRepository;
        this.questionRepository = questionRepository;
        this.questionClient = questionClient;
        this.examService = examService;
        this.transaction = transaction;
    }

    public List<PaperSummary> list() {
        return paperRepository.summaries();
    }

    /** The subject is looked up before the transaction, so no connection is held while waiting. */
    public SessionResponse start(long userId, long paperId) {
        ExamPaper found = paperRepository.findById(paperId)
                .orElseThrow(() -> new BusinessException(404, "PAPER_NOT_FOUND", "Không tìm thấy đề thi"));
        long subjectId = questionClient.subjects().stream()
                .filter(s -> s.code().equals(found.getSubjectCode()))
                .map(SubjectInfo::id)
                .findFirst()
                .orElseThrow(() -> new BusinessException(404, "SUBJECT_NOT_FOUND", "Không tìm thấy môn thi"));
        Long sessionId = transaction.execute(status -> copy(userId, paperId, subjectId));
        return examService.getSession(userId, sessionId);
    }

    private Long copy(long userId, long paperId, long subjectId) {
        ExamPaper paper = paperRepository.findById(paperId).orElseThrow();
        paper.addAttempt();

        ExamSession session = new ExamSession();
        session.setUserId(userId);
        session.setPaperId(paperId);
        session.setTitle(paper.getTitle());
        session.setConfig(Map.of("subjectId", subjectId));
        session.setTotalQuestions(paper.getQuestions().size());
        session.setDurationSeconds(paper.getMinutes() * 60);
        session.setStartTime(Instant.now());
        session.setStatus("IN_PROGRESS");
        Long sessionId = sessionRepository.save(session).getId();

        for (int i = 0; i < paper.getQuestions().size(); i++) {
            ExamPaper.Question q = paper.getQuestions().get(i);
            // Far above the ids of the question bank, and the same every time this paper is taken.
            long questionId = paperId * 1000 + i + 1;
            List<OptionSnapshot> options = new ArrayList<>();
            for (int k = 0; k < q.options().size(); k++) {
                options.add(new OptionSnapshot(questionId * 10 + k, q.options().get(k).content(),
                        q.options().get(k).correct(), k));
            }
            SessionQuestion sq = new SessionQuestion();
            sq.setSessionId(sessionId);
            sq.setQuestionId(questionId);
            sq.setType(q.type());
            // Paper questions have no topic in the bank: a negative id stands for "papers of this subject".
            sq.setTopicId(-subjectId);
            sq.setDifficulty(LEVELS.indexOf(paper.getLevel()) + 1);
            sq.setContent(q.content());
            sq.setExplanation(q.explanation());
            sq.setOptions(options);
            sq.setAcceptedAnswers(q.answers());
            sq.setPoints(q.points());
            sq.setPosition(i);
            questionRepository.save(sq);
        }
        return sessionId;
    }
}
