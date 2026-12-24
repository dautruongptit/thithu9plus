-- Snapshot question type + accepted answers; store true/false + short-answer responses.
ALTER TABLE session_questions
    ADD COLUMN type         VARCHAR(30) NOT NULL DEFAULT 'MULTIPLE_CHOICE' AFTER question_id,
    ADD COLUMN answers_json JSON        NULL;  -- accepted answers snapshot (SHORT_ANSWER)

ALTER TABLE user_answers
    ADD COLUMN false_json  JSON         NULL,  -- TRUE_FALSE: ý tô "Sai"
    ADD COLUMN text_answer VARCHAR(500) NULL;  -- SHORT_ANSWER
