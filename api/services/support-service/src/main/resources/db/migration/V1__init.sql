CREATE TABLE question_reports (
    id          BIGINT       NOT NULL AUTO_INCREMENT,
    question_id BIGINT       NOT NULL,
    user_id     BIGINT       NULL,
    reason      VARCHAR(100) NOT NULL,
    detail      TEXT         NULL,
    image_path  VARCHAR(500) NULL,
    status      VARCHAR(20)  NOT NULL DEFAULT 'OPEN',
    created_at  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_reports_question (question_id),
    KEY idx_reports_status (status)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;
