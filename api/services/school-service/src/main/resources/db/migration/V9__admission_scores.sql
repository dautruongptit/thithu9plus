-- One row per figure a school has published: campus, major, method, audience, year and, where the school
-- gives one cut-off per block, the blocks. school_majors keeps what an admin types; these rows come from the
-- checked files in documentation/du-lieu-tuyen-sinh (see R__admission_data.sql).
CREATE TABLE admission_scores (
    id             BIGINT       NOT NULL AUTO_INCREMENT,
    school_id      BIGINT       NOT NULL,
    campus         VARCHAR(100) NOT NULL,
    province       VARCHAR(100) NULL,
    major_code     VARCHAR(30)  NOT NULL,  -- empty when the school published none
    major_name     VARCHAR(255) NOT NULL,
    method         VARCHAR(20)  NOT NULL,
    scale          INT          NOT NULL,  -- what the score is out of; one method can use several
    audience       VARCHAR(150) NOT NULL,  -- empty when the row is for every candidate
    combos         VARCHAR(120) NOT NULL,  -- "A00,A01", empty when not published
    admission_year INT          NOT NULL,
    score          DECIMAL(8,4) NOT NULL,  -- some schools publish four decimals
    quota          INT          NULL,
    floor_score    DECIMAL(8,4) NULL,
    source_url     VARCHAR(500) NOT NULL,
    note           VARCHAR(600) NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_admission (school_id, campus, major_code, major_name, method, scale, audience, admission_year, combos),
    CONSTRAINT fk_admission_school FOREIGN KEY (school_id) REFERENCES schools (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;
