package vn.thithu9plus.question.seed;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.util.List;

/**
 * JSON shapes for seed files under {@code classpath:data/seed/*.json}.
 *
 * <p>One file describes one subject with its topics and questions. Natural keys
 * ({@code subject.code}, {@code topic.code} within a subject, and the trimmed
 * {@code question.content} within a topic) make loading idempotent — see
 * {@link SeedLoader}.
 */
public final class SeedData {

    private SeedData() {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Subject(String code, String name, List<Topic> topics) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Topic(String code, String name, List<Question> questions) {
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Question(String type, String content, int difficulty, String explanation,
                           List<String> answers, List<Option> options) {
        /** Defaults to MULTIPLE_CHOICE when a seed entry omits "type". */
        public String typeOrDefault() {
            return (type == null || type.isBlank()) ? "MULTIPLE_CHOICE" : type;
        }
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Option(String content, boolean correct, int position) {
    }
}
