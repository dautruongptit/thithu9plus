CREATE TABLE documents (
    id           BIGINT       NOT NULL AUTO_INCREMENT,
    title        VARCHAR(255) NOT NULL,
    subject      VARCHAR(100) NULL,
    topic        VARCHAR(255) NULL,
    description  TEXT         NULL,
    file_path    VARCHAR(500) NOT NULL,
    file_size    BIGINT       NOT NULL DEFAULT 0,
    content_type VARCHAR(100) NOT NULL DEFAULT 'application/pdf',
    downloads    BIGINT       NOT NULL DEFAULT 0,
    uploaded_by  BIGINT       NULL,
    created_at   TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_documents_subject (subject)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;
