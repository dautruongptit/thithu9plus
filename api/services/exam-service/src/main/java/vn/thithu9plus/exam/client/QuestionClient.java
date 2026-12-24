package vn.thithu9plus.exam.client;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import vn.thithu9plus.common.exception.BusinessException;
import vn.thithu9plus.exam.client.dto.DrawCommand;
import vn.thithu9plus.exam.client.dto.DrawnQuestion;

import java.util.List;

/**
 * REST client to question-service internal API (service-to-service + x-internal-token).
 */
@Component
public class QuestionClient {

    private static final ParameterizedTypeReference<List<DrawnQuestion>> QUESTION_LIST =
            new ParameterizedTypeReference<>() {
            };

    private final RestClient client;
    private final String internalToken;

    public QuestionClient(RestClient.Builder builder,
                          @Value("${app.services.question-url:http://localhost:8702}") String questionUrl,
                          @Value("${app.internal-token:}") String internalToken) {
        this.client = builder.baseUrl(questionUrl).build();
        this.internalToken = internalToken;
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
