CREATE TABLE schools (
    id              BIGINT       NOT NULL AUTO_INCREMENT,
    code            VARCHAR(50)  NOT NULL,
    name            VARCHAR(255) NOT NULL,
    region          VARCHAR(100) NULL,
    scores_json     JSON         NULL,
    tuition         VARCHAR(100) NULL,
    employment_rate INT          NULL,
    rating          DECIMAL(3,1) NULL,
    review          TEXT         NULL,
    description     TEXT         NULL,
    created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_schools_code (code),
    KEY idx_schools_region (region)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;
