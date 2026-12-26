-- Fixed exam papers (demo content, loaded from data/exam-papers.json at start-up).
CREATE TABLE exam_papers (
    id             BIGINT       NOT NULL,
    title          VARCHAR(255) NOT NULL,
    subject_code   VARCHAR(20)  NOT NULL,
    exam_year      INT          NOT NULL,
    type           VARCHAR(20)  NOT NULL,
    level          VARCHAR(20)  NOT NULL,
    source         VARCHAR(100) NOT NULL,
    attempts       INT          NOT NULL DEFAULT 0,
    minutes        INT          NOT NULL,
    question_count INT          NOT NULL,
    questions_json JSON         NOT NULL,
    PRIMARY KEY (id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

ALTER TABLE exam_sessions
    ADD COLUMN paper_id BIGINT       NULL,
    ADD COLUMN title    VARCHAR(255) NULL;
