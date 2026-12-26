-- TSA is scored out of 100, which DECIMAL(4,2) (max 99.99) cannot hold.
ALTER TABLE school_majors
    MODIFY COLUMN score_2024 DECIMAL(5,2) NULL,
    MODIFY COLUMN score_2025 DECIMAL(5,2) NULL;

-- Codes an admin has deleted or renamed away. The seeder skips them, so a bundled
-- school does not come back on restart.
CREATE TABLE retired_school_codes (
    code       VARCHAR(50) NOT NULL,
    retired_at TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (code)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;
