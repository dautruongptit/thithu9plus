-- Lịch sử has exam papers; exam-service looks the subject up here when one is started.
INSERT INTO subjects (code, name)
SELECT 'SU', 'Lịch sử' FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM subjects WHERE code = 'SU');
