-- Support 3 question types (THPT 2025): MULTIPLE_CHOICE (Phần I),
-- TRUE_FALSE (Phần II, reuses question_options as the 4 ý; is_correct = ý đúng),
-- SHORT_ANSWER (Phần III, accepted answers in answer_json).
ALTER TABLE questions
    ADD COLUMN type        VARCHAR(30) NOT NULL DEFAULT 'MULTIPLE_CHOICE' AFTER topic_id,
    ADD COLUMN answer_json JSON        NULL;
