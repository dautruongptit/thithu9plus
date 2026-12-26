-- Richer school profile + per-major benchmark scores (điểm chuẩn).
ALTER TABLE schools
    ADD COLUMN type    VARCHAR(50)  NULL AFTER name,
    ADD COLUMN address VARCHAR(255) NULL AFTER region,
    ADD COLUMN website VARCHAR(255) NULL AFTER address;

CREATE TABLE school_majors (
    id         BIGINT       NOT NULL AUTO_INCREMENT,
    school_id  BIGINT       NOT NULL,
    code       VARCHAR(50)  NOT NULL,                 -- mã ngành, e.g. IT1
    name       VARCHAR(255) NOT NULL,                 -- tên ngành đào tạo
    combos     VARCHAR(255) NULL,                     -- tổ hợp, comma-separated e.g. "A00,A01"
    method     VARCHAR(50)  NOT NULL DEFAULT 'THPT',  -- phương thức: THPT | TSA
    score_2024 DECIMAL(4,2) NULL,
    score_2025 DECIMAL(4,2) NULL,
    position   INT          NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    UNIQUE KEY uk_major (school_id, code, method),
    KEY idx_major_school (school_id),
    CONSTRAINT fk_major_school FOREIGN KEY (school_id) REFERENCES schools (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;
