-- Extra figures for the benchmark table and the comparison page.
ALTER TABLE school_majors
    ADD COLUMN score_2023  DECIMAL(4,2) NULL AFTER method,
    ADD COLUMN floor_score DECIMAL(4,2) NULL,   -- điểm sàn 2025
    ADD COLUMN quota       INT          NULL;   -- chỉ tiêu 2025
