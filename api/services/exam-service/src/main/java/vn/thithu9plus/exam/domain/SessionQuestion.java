package vn.thithu9plus.exam.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.util.List;

@Entity
@Table(name = "session_questions")
public class SessionQuestion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "session_id", nullable = false)
    private Long sessionId;

    @Column(name = "question_id", nullable = false)
    private Long questionId;

    @Column(nullable = false, length = 30)
    private String type = "MULTIPLE_CHOICE";

    @Column(name = "topic_id")
    private Long topicId;

    @Column(nullable = false)
    private int difficulty;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String content;

    @Column(columnDefinition = "TEXT")
    private String explanation;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "options_json", nullable = false)
    private List<OptionSnapshot> options;

    /** Accepted answers snapshot for SHORT_ANSWER (server-side grading); hidden from the room. */
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "answers_json")
    private List<String> acceptedAnswers;

    /** Points this question is worth. */
    @Column(nullable = false)
    private Double points = 1.0;

    @Column(nullable = false)
    private int position;

    /** Set when the paper is handed in. */
    @Column
    private Boolean correct;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getSessionId() { return sessionId; }
    public void setSessionId(Long sessionId) { this.sessionId = sessionId; }
    public Long getQuestionId() { return questionId; }
    public void setQuestionId(Long questionId) { this.questionId = questionId; }
    public Double getPoints() { return points; }
    public void setPoints(Double points) { this.points = points; }
    public String getType() { return type; }
    public void setType(String type) { this.type = type; }
    public List<String> getAcceptedAnswers() { return acceptedAnswers; }
    public void setAcceptedAnswers(List<String> acceptedAnswers) { this.acceptedAnswers = acceptedAnswers; }
    public Long getTopicId() { return topicId; }
    public void setTopicId(Long topicId) { this.topicId = topicId; }
    public int getDifficulty() { return difficulty; }
    public void setDifficulty(int difficulty) { this.difficulty = difficulty; }
    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }
    public String getExplanation() { return explanation; }
    public void setExplanation(String explanation) { this.explanation = explanation; }
    public List<OptionSnapshot> getOptions() { return options; }
    public void setOptions(List<OptionSnapshot> options) { this.options = options; }
    public int getPosition() { return position; }
    public void setPosition(int position) { this.position = position; }
    public Boolean getCorrect() { return correct; }
    public void setCorrect(Boolean correct) { this.correct = correct; }
}
