package vn.thithu9plus.exam.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import vn.thithu9plus.common.exception.BusinessException;
import vn.thithu9plus.common.security.JwtUtil;
import vn.thithu9plus.exam.client.QuestionClient;
import vn.thithu9plus.exam.client.dto.DrawnQuestion;
import vn.thithu9plus.exam.client.dto.SubjectInfo;
import vn.thithu9plus.exam.client.dto.TopicInfo;
import vn.thithu9plus.exam.dto.GenerateRequest;
import vn.thithu9plus.exam.dto.ProgressResponse;
import vn.thithu9plus.exam.dto.ProgressResponse.SubjectProgress;
import vn.thithu9plus.exam.dto.ProgressResponse.TopicProgress;
import vn.thithu9plus.exam.dto.ReviewAnswerRequest;
import vn.thithu9plus.exam.dto.ReviewResponse;
import vn.thithu9plus.exam.dto.SubmitRequest;
import vn.thithu9plus.exam.migration.PaperBatch;
import vn.thithu9plus.exam.migration.V7__LoadExamPapers;
import vn.thithu9plus.exam.scheduler.AutoExpire;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicLong;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.when;

/**
 * Progress and wrong-answer review against a database; question-service is a mock.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class ReviewFlowTest {

    /** H2 on a developer's machine; a real MySQL in CI, where TEST_MYSQL is its "host:port". */
    @DynamicPropertySource
    static void database(DynamicPropertyRegistry properties) {
        String mysql = System.getenv("TEST_MYSQL");
        properties.add("spring.datasource.url", () -> mysql == null
                ? "jdbc:h2:mem:exam;MODE=MySQL;DATABASE_TO_LOWER=TRUE;CASE_INSENSITIVE_IDENTIFIERS=TRUE"
                : "jdbc:mysql://" + mysql + "/exam_test?createDatabaseIfNotExist=true&allowPublicKeyRetrieval=true&useSSL=false");
        properties.add("spring.datasource.username", () -> mysql == null ? "sa" : "root");
        properties.add("spring.datasource.password", () -> mysql == null ? "" : System.getenv("TEST_MYSQL_PASSWORD"));
        // H2 cannot run the MySQL-only syntax of V2, so there the tables come from the entities.
        properties.add("spring.flyway.enabled", () -> mysql != null);
        properties.add("spring.jpa.hibernate.ddl-auto", () -> mysql == null ? "create" : "none");
    }

    private static final SubjectInfo TOAN = new SubjectInfo(1L, "TOAN", "Toán");
    private static final SubjectInfo HOA = new SubjectInfo(2L, "HOA", "Hóa học");
    private static final long RIGHT = 1, WRONG = 2, BLANK = 0;
    private static final AtomicLong USERS = new AtomicLong(100);

    @Autowired
    private ExamService exams;
    @Autowired
    private ReviewService reviews;
    @Autowired
    private PaperService papers;
    @Autowired
    private javax.sql.DataSource dataSource;
    @Autowired
    private QuestionResultBackfill backfill;
    @Autowired
    private JdbcTemplate jdbc;
    @Autowired
    private JwtUtil jwt;
    @Value("${local.server.port}")
    private int port;
    @MockitoBean
    private QuestionClient questions;
    @MockitoBean
    private AutoExpire autoExpire; // uses MySQL-only SQL

    private final HttpClient http = HttpClient.newHttpClient();
    private long user;

    /** Writes the papers as their migration does; on H2, where Flyway is off, this is what puts them there. */
    private void loadPapers() throws Exception {
        try (var connection = dataSource.getConnection()) {
            PaperBatch.load(connection, V7__LoadExamPapers.FILE);
        }
    }

    @BeforeEach
    void setUp() throws Exception {
        loadPapers();
        user = USERS.incrementAndGet();
        when(questions.subjects()).thenReturn(List.of(TOAN, HOA));
        when(questions.subjectCode(1L)).thenReturn("TOAN");
        when(questions.subjectCode(2L)).thenReturn("HOA");
        when(questions.topics()).thenReturn(List.of(new TopicInfo(11L, 1L, "HS", "Hàm số"),
                new TopicInfo(12L, 1L, "XS", "Xác suất"), new TopicInfo(21L, 2L, "ES", "Este")));
    }

    /** A choice question whose correct option is {@code id * 10 + RIGHT}. */
    private static DrawnQuestion question(long id, long topicId) {
        return new DrawnQuestion(id, topicId, "MULTIPLE_CHOICE", "Câu " + id, 1, "Vì vậy", null, List.of(
                new DrawnQuestion.DrawnOption(id * 10 + RIGHT, "đúng", true, 0),
                new DrawnQuestion.DrawnOption(id * 10 + WRONG, "sai", false, 1)));
    }

    /** Draws a paper of the given questions, not handed in yet. */
    private long start(long subjectId, DrawnQuestion... paper) {
        when(questions.draw(any())).thenReturn(List.of());
        when(questions.draw(argThat(c -> c != null && "MULTIPLE_CHOICE".equals(c.type())))).thenReturn(Arrays.asList(paper));
        return exams.generate(user, new GenerateRequest(subjectId, null, null, null, null, null)).id();
    }

    /** {@code answers}: question id -> RIGHT, WRONG or BLANK. */
    private long handIn(long session, Map<Long, Long> answers) {
        exams.submit(user, session, new SubmitRequest(answers.entrySet().stream()
                .map(a -> new SubmitRequest.AnswerInput(a.getKey(), a.getValue() == BLANK ? List.of() : List.of(a.getKey() * 10 + a.getValue()), List.of(), ""))
                .toList()));
        return session;
    }

    private List<Long> toReview(long subjectId) {
        return reviews.toReview(user, subjectId).questions().stream().map(ReviewResponse.ReviewQuestion::questionId).toList();
    }

    private boolean review(long questionId, long option) {
        return reviews.answer(user, questionId, new ReviewAnswerRequest(List.of(questionId * 10 + option), null, null)).correct();
    }

    /** Moves everything so far into the past, because timestamps have whole seconds. */
    private void anHourPasses() {
        jdbc.update("update exam_sessions set submitted_at = submitted_at - interval '1' hour where user_id = ? and submitted_at is not null", user);
        jdbc.update("update review_answers set answered_at = answered_at - interval '1' hour where user_id = ?", user);
    }

    @Test
    void aFixedPaperIsTakenLikeAnyOtherExam() {
        var session = papers.start(user, 1001);
        assertEquals(22, session.totalQuestions());
        assertEquals(90 * 60, session.durationSeconds());

        var first = session.questions().get(0);
        var result = exams.submit(user, session.id(), new SubmitRequest(List.of(new SubmitRequest.AnswerInput(
                first.questionId(), List.of(first.options().get(0).id()), List.of(), ""))));
        assertEquals(1001L, result.paperId());
        assertEquals(1L, result.subjectId());
        assertTrue(result.title().contains("Toán"));
        assertEquals(1001001L, result.questions().get(0).questionId());

        // The skipped questions are now waiting for review under the paper's subject.
        assertTrue(toReview(1).contains(1001002L));
        assertEquals("Đề luyện tập", reviews.toReview(user, 1).questions().get(0).topic());

        // Loading the papers again, as a later correction would, keeps the attempt counts.
        int attempts = attemptsOf(1001);
        assertTrue(attempts > 0);
        assertDoesNotThrow(this::loadPapers);
        assertEquals(attempts, attemptsOf(1001));
    }

    private int attemptsOf(long paperId) {
        return papers.list().stream().filter(p -> p.id() == paperId).findFirst().orElseThrow().attempts();
    }

    /** Spring Boot must hand the Java migration to Flyway; only a real MySQL runs the migrations. */
    @Test
    void onMySqlTheMigrationLoadsThePapers() {
        org.junit.jupiter.api.Assumptions.assumeTrue(System.getenv("TEST_MYSQL") != null);
        assertEquals(1, jdbc.queryForObject("SELECT COUNT(*) FROM flyway_schema_history WHERE version = '7' AND success = 1", Integer.class));
    }

    @Test
    void wrongAndSkippedQuestionsAreReviewed_untilAnsweredCorrectly_andComeBackWhenMissedAgain() {
        handIn(start(1, question(1, 11), question(2, 11), question(3, 12)), Map.of(1L, RIGHT, 2L, WRONG, 3L, BLANK));
        assertEquals(List.of(2L, 3L), toReview(1));
        assertEquals(List.of(), toReview(2));

        assertFalse(review(2, WRONG));
        assertEquals(List.of(2L, 3L), toReview(1));
        assertTrue(review(2, RIGHT));
        assertEquals(List.of(3L), toReview(1));

        anHourPasses();
        handIn(start(1, question(2, 11), question(3, 12)), Map.of(2L, WRONG, 3L, RIGHT));
        assertEquals(List.of(2L), toReview(1), "missed again in a newer paper; 3 is now right");
        assertEquals(2, reviews.toReview(user, 1).questions().get(0).wrongCount());

        assertTrue(review(2, RIGHT));
        assertFalse(review(2, WRONG));
        assertEquals(List.of(2L), toReview(1), "a later wrong review counts too");
    }

    @Test
    void solutionsComeOnlyAfterAnswering_andOnlyForOwnHandedInPapers() {
        long running = start(1, question(5, 11), question(6, 11));
        assertEquals(404, assertThrows(BusinessException.class, () -> review(5, RIGHT)).getStatus(), "still in the exam");
        handIn(running, Map.of(5L, WRONG, 6L, RIGHT));
        var result = reviews.answer(user, 5, new ReviewAnswerRequest(null, null, null));
        assertFalse(result.correct());
        assertEquals("Vì vậy", result.explanation());

        user = USERS.incrementAndGet();
        assertEquals(404, assertThrows(BusinessException.class, () -> review(5, RIGHT)).getStatus(), "someone else's");
        assertEquals(List.of(), toReview(1));
    }

    @Test
    void progressCountsPapersAndTopics_weakestTopicFirst_withoutBlankPapers() {
        assertEquals(new ProgressResponse(0, List.of()), reviews.progress(user));
        handIn(start(1, question(1, 11), question(2, 11), question(3, 12)), Map.of(1L, RIGHT, 2L, RIGHT, 3L, WRONG));
        handIn(start(1, question(1, 11), question(4, 12)), Map.of(1L, WRONG, 4L, RIGHT));
        handIn(start(1, question(7, 11), question(8, 12)), Map.of(7L, BLANK, 8L, BLANK));
        handIn(start(2, question(9, 21)), Map.of(9L, RIGHT));

        ProgressResponse progress = reviews.progress(user);
        assertEquals(3, progress.papers());
        assertEquals(List.of(TOAN, HOA), progress.subjects().stream().map(SubjectProgress::subject).toList());
        SubjectProgress toan = progress.subjects().get(0);
        assertEquals(2, toan.papers());
        assertEquals(List.of(6.67, 5.0), toan.scores().stream().map(ProgressResponse.PaperScore::score).toList());
        assertEquals(5.84, toan.average());
        assertEquals(6.67, toan.best());
        assertEquals(2, toan.toReview());
        assertEquals(List.of(new TopicProgress(12L, "Xác suất", 1, 2), new TopicProgress(11L, "Hàm số", 2, 3)), toan.topics());
        assertEquals(0, progress.subjects().get(1).toReview());
    }

    @Test
    void earlierPapersAreMarkedAtStartup() {
        long session = handIn(start(1, question(1, 11), question(2, 11)), Map.of(1L, RIGHT, 2L, WRONG));
        jdbc.update("update exam_sessions set answered_count = null where id = ?", session);
        jdbc.update("update session_questions set correct = null where session_id = ?", session);
        assertEquals(0, reviews.progress(user).papers());

        backfill.run(null);
        backfill.run(null);
        assertEquals(1, reviews.progress(user).papers());
        assertEquals(List.of(2L), toReview(1));
        assertEquals(5.0, exams.result(user, session).score());
    }

    @Test
    void aRoundIsLimited_andAnswersAreNotInIt() throws Exception {
        DrawnQuestion[] many = new DrawnQuestion[ReviewService.ROUND + 5];
        for (int i = 0; i < many.length; i++) {
            many[i] = question(1000 + i, 11);
        }
        handIn(start(1, many), Map.of(1000L, WRONG));
        HttpResponse<String> res = call("GET", "/review?subjectId=1", null, true);
        assertEquals(200, res.statusCode());
        assertTrue(res.body().startsWith("{\"total\":" + many.length));
        assertEquals(ReviewService.ROUND, res.body().split("\"questionId\"").length - 1);
        assertFalse(res.body().contains("correct") || res.body().contains("Vì vậy"), res.body());
        assertTrue(res.body().contains("\"topic\":\"Hàm số\""));
        assertTrue(call("POST", "/review/1000", "{\"selectedOptionIds\":[10001]}", true).body().contains("\"correct\":true"));
    }

    @Test
    void needsASignedInStudentAndValidInput() throws Exception {
        assertEquals(401, call("GET", "/progress", null, false).statusCode());
        assertEquals(401, call("GET", "/review?subjectId=1", null, false).statusCode());
        assertEquals(401, call("POST", "/review/1", "{}", false).statusCode());
        assertEquals(200, call("GET", "/progress", null, true).statusCode());
        assertEquals(400, call("GET", "/review", null, true).statusCode());
        assertEquals(400, call("POST", "/review/1", "{\"textAnswer\":\"%s\"}".formatted("1".repeat(501)), true).statusCode());
    }

    private HttpResponse<String> call(String method, String path, String body, boolean signedIn) throws Exception {
        HttpRequest.Builder req = HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/api/exams" + path))
                .header("Content-Type", "application/json")
                .method(method, body == null ? HttpRequest.BodyPublishers.noBody() : HttpRequest.BodyPublishers.ofString(body));
        if (signedIn) {
            req.header("Cookie", "auth_token=" + jwt.issue(Map.of("id", user), 60_000));
        }
        return http.send(req.build(), HttpResponse.BodyHandlers.ofString());
    }
}
