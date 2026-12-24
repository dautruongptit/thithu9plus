CREATE TABLE exam_sessions (
    id               BIGINT       NOT NULL AUTO_INCREMENT,
    user_id          BIGINT       NOT NULL,
    config_json      JSON         NULL,
    total_questions  INT          NOT NULL DEFAULT 0,
    duration_seconds INT          NOT NULL DEFAULT 0,
    start_time       TIMESTAMP    NOT NULL,
    status           VARCHAR(20)  NOT NULL DEFAULT 'IN_PROGRESS',
    score            DECIMAL(5,2) NULL,
    correct_count    INT          NULL,
    submitted_at     TIMESTAMP    NULL,
    created_at       TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_sessions_user (user_id),
    KEY idx_sessions_status (status)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE session_questions (
    id           BIGINT  NOT NULL AUTO_INCREMENT,
    session_id   BIGINT  NOT NULL,
    question_id  BIGINT  NOT NULL,
    topic_id     BIGINT  NULL,
    difficulty   INT     NOT NULL DEFAULT 1,
    content      TEXT    NOT NULL,
    explanation  TEXT    NULL,
    options_json JSON    NOT NULL,
    position     INT     NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    KEY idx_sq_session (session_id),
    CONSTRAINT fk_sq_session FOREIGN KEY (session_id) REFERENCES exam_sessions (id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

CREATE TABLE user_answers (
    id            BIGINT    NOT NULL AUTO_INCREMENT,
    session_id    BIGINT    NOT NULL,
    question_id   BIGINT    NOT NULL,
    selected_json JSON      NULL,
    created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_answers_session (session_id),
    CONSTRAINT fk_answers_session FOREIGN KEY (session_id) REFERENCES exam_sessions (id)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;
