-- Fields behind the library filters, sorting and the detail page.
ALTER TABLE documents
    ADD COLUMN grade    INT          NULL,
    ADD COLUMN doc_type VARCHAR(50)  NULL,
    ADD COLUMN views    BIGINT       NOT NULL DEFAULT 0,
    ADD COLUMN tags     VARCHAR(500) NULL;

-- Rows the seeder already published. New installs get the same values from DocumentSeedData.
UPDATE documents SET grade = 12 WHERE file_path LIKE 'seed-%';
UPDATE documents SET doc_type = 'Lý thuyết' WHERE file_path LIKE 'seed-%-trong-tam.pdf';
UPDATE documents SET doc_type = 'Bài tập' WHERE file_path LIKE 'seed-%-tu-luyen.pdf';
UPDATE documents SET tags = CONCAT(subject, ',Lớp 12,', doc_type, ',Ôn thi THPT') WHERE file_path LIKE 'seed-%';
