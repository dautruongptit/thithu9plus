-- Points each question is worth (official per-part weighting). Existing rows keep equal weighting.
ALTER TABLE session_questions
    ADD COLUMN points DECIMAL(4,2) NOT NULL DEFAULT 1.00;
