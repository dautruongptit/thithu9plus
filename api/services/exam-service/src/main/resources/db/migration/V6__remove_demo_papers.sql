-- The made-up demo papers (ids 101 to 508) give way to real exam papers. Attempts already taken keep
-- their own copy of the questions, so history and results are not affected.
DELETE FROM exam_papers WHERE id BETWEEN 101 AND 508;
