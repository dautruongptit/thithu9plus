package vn.thithu9plus.exam.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;

/** The student's last answer to a question while reviewing it outside an exam. */
@Entity
@Table(name = "review_answers")
public class ReviewAnswer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Column(name = "question_id", nullable = false)
    private Long questionId;

    @Column(nullable = false)
    private boolean correct;

    @Column(name = "answered_at", nullable = false)
    private Instant answeredAt;

    protected ReviewAnswer() {
    }

    public ReviewAnswer(Long userId, Long questionId, boolean correct, Instant answeredAt) {
        this.userId = userId;
        this.questionId = questionId;
        this.correct = correct;
        this.answeredAt = answeredAt;
    }

    public Long getQuestionId() { return questionId; }
    public Instant getAnsweredAt() { return answeredAt; }
}
