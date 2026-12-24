package vn.thithu9plus.question.domain;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import org.hibernate.annotations.BatchSize;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "questions")
public class Question {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "topic_id", nullable = false)
    private Long topicId;

    /** MULTIPLE_CHOICE | TRUE_FALSE | SHORT_ANSWER. */
    @Column(nullable = false, length = 30)
    private String type = "MULTIPLE_CHOICE";

    @Column(columnDefinition = "TEXT", nullable = false)
    private String content;

    @Column(nullable = false)
    private int difficulty;

    @Column(columnDefinition = "TEXT")
    private String explanation;

    /** Accepted answers for SHORT_ANSWER (normalized on compare); null otherwise. */
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "answer_json")
    private List<String> acceptedAnswers;

    @OneToMany(mappedBy = "question", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("position")
    @BatchSize(size = 100)
    private List<QuestionOption> options = new ArrayList<>();

    public void addOption(QuestionOption option) {
        option.setQuestion(this);
        this.options.add(option);
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getTopicId() { return topicId; }
    public void setTopicId(Long topicId) { this.topicId = topicId; }
    public String getType() { return type; }
    public void setType(String type) { this.type = type; }
    public List<String> getAcceptedAnswers() { return acceptedAnswers; }
    public void setAcceptedAnswers(List<String> acceptedAnswers) { this.acceptedAnswers = acceptedAnswers; }
    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }
    public int getDifficulty() { return difficulty; }
    public void setDifficulty(int difficulty) { this.difficulty = difficulty; }
    public String getExplanation() { return explanation; }
    public void setExplanation(String explanation) { this.explanation = explanation; }
    public List<QuestionOption> getOptions() { return options; }
    public void setOptions(List<QuestionOption> options) { this.options = options; }
}
