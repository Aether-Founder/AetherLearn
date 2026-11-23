# Toetsweek 2 content

Separate content tree for `/toetsweek2`. The subject list itself comes from
`content/subjects/index.json` — this folder only holds the chapters,
paragraphs, learning sets and files that admins add for the test week.

## Structure

```
content/toetsweek2/{subject-id}/
  chapters/
    {chapter-id}/
      chapter.json            # { "id", "title", "order", "description"? }
      paragraphs/
        {paragraph-id}.json   # { "id", "number"?, "title", "goal"|"summary"?, "content"? }
      learning-sets/
        {learnset-id}.json    # { "title", "description"?, "url"? }
```

- `{subject-id}` must match an id in `content/subjects/index.json`.
- Subjects `lichamelijke-opvoeding`, `mentoraat` and `decanaat` are excluded.
- `learning-sets/*.json`: `url` is optional — when set, the button links
  there; otherwise it falls back to `/study-sets`.
- Local files (PDFs etc.) go in `public/toetsweek2-files/{subject-id}/...`
  (see that folder's README.txt).
- Per-subject test dates / hiding are managed at `/admin/testweek2`
  (stored in `content/toetsweek2.json`).
