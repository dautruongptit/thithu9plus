package vn.thithu9plus.exam.web;

import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vn.thithu9plus.exam.auth.AuthSupport;
import vn.thithu9plus.exam.dto.GenerateRequest;
import vn.thithu9plus.exam.dto.HistoryItem;
import vn.thithu9plus.exam.dto.ProgressResponse;
import vn.thithu9plus.exam.dto.ResultResponse;
import vn.thithu9plus.exam.dto.ReviewAnswerRequest;
import vn.thithu9plus.exam.dto.ReviewResponse;
import vn.thithu9plus.exam.dto.SessionResponse;
import vn.thithu9plus.exam.dto.SubmitRequest;
import vn.thithu9plus.exam.service.ExamHistoryService;
import vn.thithu9plus.exam.service.ExamService;
import vn.thithu9plus.exam.service.PaperService;
import vn.thithu9plus.exam.dto.PaperSummary;
import vn.thithu9plus.exam.service.ReviewService;

import java.util.List;

@RestController
@RequestMapping("/api/exams")
public class ExamController {

    private static final String ACCESS_COOKIE = "auth_token";

    private final ExamService examService;
    private final ExamHistoryService historyService;
    private final ReviewService reviewService;
    private final AuthSupport authSupport;
    private final PaperService paperService;

    public ExamController(ExamService examService, ExamHistoryService historyService,
                          ReviewService reviewService, AuthSupport authSupport, PaperService paperService) {
        this.paperService = paperService;
        this.examService = examService;
        this.historyService = historyService;
        this.reviewService = reviewService;
        this.authSupport = authSupport;
    }

    /** Public: the list carries no questions. */
    @GetMapping("/papers")
    public List<PaperSummary> papers() {
        return paperService.list();
    }

    @PostMapping("/papers/{id}/start")
    public SessionResponse startPaper(@PathVariable long id,
                                      @CookieValue(name = ACCESS_COOKIE, required = false) String token) {
        return paperService.start(authSupport.requireUserId(token), id);
    }

    @PostMapping("/generate")
    public SessionResponse generate(@Valid @RequestBody GenerateRequest req,
                                    @CookieValue(name = ACCESS_COOKIE, required = false) String token) {
        return examService.generate(authSupport.requireUserId(token), req);
    }

    @GetMapping("/sessions/{id}")
    public SessionResponse session(@PathVariable long id,
                                   @CookieValue(name = ACCESS_COOKIE, required = false) String token) {
        return examService.getSession(authSupport.requireUserId(token), id);
    }

    @PostMapping("/sessions/{id}/submit")
    public ResultResponse submit(@PathVariable long id,
                                 @Valid @RequestBody SubmitRequest req,
                                 @CookieValue(name = ACCESS_COOKIE, required = false) String token) {
        return examService.submit(authSupport.requireUserId(token), id, req);
    }

    @GetMapping("/sessions/{id}/result")
    public ResultResponse result(@PathVariable long id,
                                 @CookieValue(name = ACCESS_COOKIE, required = false) String token) {
        return examService.result(authSupport.requireUserId(token), id);
    }

    @GetMapping("/sessions")
    public List<HistoryItem> history(@CookieValue(name = ACCESS_COOKIE, required = false) String token) {
        return historyService.history(authSupport.requireUserId(token));
    }

    @GetMapping("/progress")
    public ProgressResponse progress(@CookieValue(name = ACCESS_COOKIE, required = false) String token) {
        return reviewService.progress(authSupport.requireUserId(token));
    }

    @GetMapping("/review")
    public ReviewResponse review(@RequestParam long subjectId,
                                 @CookieValue(name = ACCESS_COOKIE, required = false) String token) {
        return reviewService.toReview(authSupport.requireUserId(token), subjectId);
    }

    @PostMapping("/review/{questionId}")
    public ResultResponse.ResultQuestion answerReview(@PathVariable long questionId,
                                                      @Valid @RequestBody ReviewAnswerRequest req,
                                                      @CookieValue(name = ACCESS_COOKIE, required = false) String token) {
        return reviewService.answer(authSupport.requireUserId(token), questionId, req);
    }
}
