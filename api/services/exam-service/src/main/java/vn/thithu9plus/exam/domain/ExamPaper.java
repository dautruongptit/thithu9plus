package vn.thithu9plus.exam.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.util.List;

/** A fixed paper. Its questions are copied into the session when a student starts it. */
@Entity
@Table(name = "exam_papers")
public class ExamPaper {

    public record Question(String type, String content, String explanation, double points,
                           List<Option> options, List<String> answers) {
    }

    public record Option(String content, boolean correct) {
    }

    @Id
    private Long id;
    private String title;
    @Column(name = "subject_code")
    private String subjectCode;
    @Column(name = "exam_year")
    private int year;
    private String type;
    private String level;
    private String source;
    private int attempts;
    private int minutes;
    @Column(name = "question_count")
    private int questionCount;
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "questions_json")
    private List<Question> questions;

    protected ExamPaper() {
    }

    public ExamPaper(Long id, String title, String subjectCode, int year, String type, String level,
                     String source, int attempts, int minutes, List<Question> questions) {
        this.id = id;
        this.title = title;
        this.subjectCode = subjectCode;
        this.year = year;
        this.type = type;
        this.level = level;
        this.source = source;
        this.attempts = attempts;
        this.minutes = minutes;
        this.questionCount = questions.size();
        this.questions = questions;
    }

    public Long getId() { return id; }
    public String getTitle() { return title; }
    public String getSubjectCode() { return subjectCode; }
    public int getMinutes() { return minutes; }
    public String getLevel() { return level; }
    public List<Question> getQuestions() { return questions; }
    public void addAttempt() { attempts++; }

    /** Takes the text of a newer version of this paper; how often it was attempted stays. */
    public void replaceContent(String title, String subjectCode, int year, String type, String level,
                               String source, int minutes, List<Question> questions) {
        this.title = title;
        this.subjectCode = subjectCode;
        this.year = year;
        this.type = type;
        this.level = level;
        this.source = source;
        this.minutes = minutes;
        this.questionCount = questions.size();
        this.questions = questions;
    }
}
