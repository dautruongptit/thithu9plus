-- Its answer (10200) does not fit the 4 boxes of the answer sheet; the seed now has a replacement.
DELETE o FROM question_options o JOIN questions q ON q.id = o.question_id
 WHERE q.type = 'SHORT_ANSWER' AND q.content = 'Gen có 6000 nuclêôtit dài bao nhiêu angstrom (Å)?';
DELETE FROM questions WHERE type = 'SHORT_ANSWER' AND content = 'Gen có 6000 nuclêôtit dài bao nhiêu angstrom (Å)?';
