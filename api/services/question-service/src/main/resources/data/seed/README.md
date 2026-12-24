# Question-bank seed data

Each `*.json` file in this folder describes **one subject** and is loaded on startup
when `SEED_ON_START=true`. Loading is **idempotent**: re-running with the same data
inserts nothing new (see `vn.thithu9plus.question.seed.SeedLoader`).

## File format

```json
{
  "code": "TOAN",          // subject natural key (UNIQUE) — do not change once live
  "name": "Toán",
  "topics": [
    {
      "code": "HAMSO",      // topic natural key, unique within the subject
      "name": "Khảo sát hàm số",
      "questions": [
        {
          "content": "…",   // question text; natural key within the topic (trimmed)
          "difficulty": 4,   // 1..10 (values outside are clamped)
          "explanation": "…",
          "options": [
            {"content": "A", "correct": false, "position": 1},
            {"content": "B", "correct": true,  "position": 2},
            {"content": "C", "correct": false, "position": 3},
            {"content": "D", "correct": false, "position": 4}
          ]
        }
      ]
    }
  ]
}
```

## Rules (enforced by `SeedDataValidationTest`)

- Subject `code`, topic `code`, question `content`, and options are required and non-blank.
- Topic `code` is unique within its subject; question `content` is unique within its topic.
- Each question has **at least 2 options** and **exactly one** `correct: true`.
- Option `position` values are unique within a question.
- `difficulty` is between 1 and 10.

## Idempotency / natural keys

- `subjects.code` is UNIQUE → upsert.
- `topics (subject_id, code)` is UNIQUE → upsert.
- `questions` have no DB-level natural key, so an existing question is recognised by its
  **trimmed `content`** within the topic and skipped on re-run. Because of this, **editing
  an existing question's text creates a new question** rather than updating it — change
  wording via a migration/admin tool if needed, or keep seed text stable.

## Scaling toward ~2100 questions

- Keep three subjects / 22 topics (`code`s stable); grow the `questions` arrays.
- You may split a subject across several files (e.g. `01-toan-a.json`, `01-toan-b.json`)
  as long as each file repeats the same subject/topic `code`s — the upsert merges them.
- No schema change is required; `questions.id` is auto-increment.
