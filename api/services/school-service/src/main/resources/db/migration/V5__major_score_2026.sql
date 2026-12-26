-- Điểm chuẩn năm 2026. Left empty until entered from each school's announcement.
ALTER TABLE school_majors
    ADD COLUMN score_2026 DECIMAL(4,2) NULL AFTER score_2025;
