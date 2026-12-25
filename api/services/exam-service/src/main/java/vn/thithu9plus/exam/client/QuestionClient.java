package vn.thithu9plus.exam.client;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import vn.thithu9plus.common.exception.BusinessException;
import vn.thithu9plus.exam.client.dto.DrawCommand;
import vn.thithu9plus.exam.client.dto.DrawnQuestion;
import vn.thithu9plus.exam.client.dto.SubjectInfo;
import vn.thithu9plus.exam.client.dto.TopicInfo;

import java.util.List;

/**
 * REST client to question-service internal API (service-to-service + x-internal-token).
 */
@Component
public class QuestionClient {

    private static final ParameterizedTypeReference<List<DrawnQuestion>> QUESTION_LIST =
            new ParameterizedTypeReference<>() {
            };

    private static final ParameterizedTypeReference<List<SubjectInfo>> SUBJECT_LIST =
            new ParameterizedTypeReference<>() {
            };

    private static final ParameterizedTypeReference<List<TopicInfo>> TOPIC_LIST =
            new ParameterizedTypeReference<>() {
            };

    private final RestClient client;
    private final String internalToken;

    public QuestionClient(@Value("${app.services.question-url:http://localhost:8702}") String questionUrl,
                          @Value("${app.internal-token:}") String internalToken) {
        this.client = RestClient.builder().baseUrl(questionUrl).build();
        this.internalToken = internalToken;
    }

    /** All subjects, in one call. */
    public List<SubjectInfo> subjects() {
        List<SubjectInfo> subjects;
        try {
            subjects = client.get().uri("/api/questions/subjects").retrieve().body(SUBJECT_LIST);
        } catch (Exception e) {
            throw new BusinessException(502, "QUESTION_SERVICE_UNAVAILABLE", "Không lấy được danh sách môn");
        }
        return subjects == null ? List.of() : subjects;
    }

    /** Topics of every subject, in one call. */
    public List<TopicInfo> topics() {
        List<TopicInfo> topics;
        try {
            topics = client.get().uri("/api/questions/topics").retrieve().body(TOPIC_LIST);
        } catch (Exception e) {
            throw new BusinessException(502, "QUESTION_SERVICE_UNAVAILABLE", "Không lấy được danh sách chuyên đề");
        }
        return topics == null ? List.of() : topics;
    }

    /** Subject code (e.g. TOAN) for an id; the exam rules are keyed by code. */
    public String subjectCode(long subjectId) {
        return subjects().stream()
                .filter(s -> s.id() == subjectId)
                .map(SubjectInfo::code)
                .findFirst()
                .orElseThrow(() -> new BusinessException(404, "SUBJECT_NOT_FOUND", "Không tìm thấy môn thi"));
    }

    public List<DrawnQuestion> draw(DrawCommand command) {
        try {
            return client.post()
                    .uri("/internal/questions/draw")
                    .header("x-internal-token", internalToken)
                    .body(command)
                    .retrieve()
                    .body(QUESTION_LIST);
        } catch (Exception e) {
            throw new BusinessException(502, "QUESTION_SERVICE_UNAVAILABLE", "Không lấy được câu hỏi: " + e.getMessage());
        }
    }
}
