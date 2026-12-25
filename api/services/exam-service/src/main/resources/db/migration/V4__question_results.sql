-- Whether each question was answered correctly, so wrong answers and progress can be queried.
ALTER TABLE session_questions ADD COLUMN correct BOOLEAN NULL;

-- NULL until the questions of the paper are marked one by one; 0 = handed in blank.
ALTER TABLE exam_sessions ADD COLUMN answered_count INT NULL;

-- The last answer given while reviewing a question outside an exam.
CREATE TABLE review_answers (
    id          BIGINT    NOT NULL AUTO_INCREMENT,
    user_id     BIGINT    NOT NULL,
    question_id BIGINT    NOT NULL,
    correct     BOOLEAN   NOT NULL,
    answered_at TIMESTAMP NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_review_answer (user_id, question_id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;
