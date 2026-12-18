# Toetsweek 2 content

Separate content tree for `/toetsweek2`. The subject list itself comes from
`content/subjects/index.json` — this folder only holds the chapters,
paragraphs, learning sets and files that admins add for the test week.

## Structure

```
content/archive/exam-week/{subject-id}/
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
- Local files (PDFs etc.) go in `public/examweek-files/{subject-id}/...`
  (see that folder's README.txt).
- Per-subject test dates / hiding are managed at `/admin/testweek2`
  (stored in `content/archive/exam-week.json`).

## Specs & reproducible builds

Everything under `content/archive/exam-week/{subject-id}/`,
`public/examweek-files/{subject-id}/`, the TW2 learnpage JSONs in
`content/subjects/{subject-id}/`, and `learnpages.json` are **generated** —
do not edit them by hand. Edit the spec instead:

```
content/archive/exam-week/specs/{subject-id}.json
```

Spec format:

```json
{
  "sourceDir": "MapFolderName",
  "subjectFiles": ["file-at-subject-root.pdf"],
  "chapters": [
    {
      "id": "h2",
      "title": "H2 - Elektriciteit",
      "order": 1,
      "learnset": { "title": "Oefensets", "description": "...", "url": "/study-sets" },
      "paragraphs": [
        { "id": "h2-presentatie", "title": "Presentatie", "number": "1",
          "files": ["H2/H2 - Elektriciteit.pptx"] }
      ]
    }
  ],
  "learnpages": [
    { "src": "MapFolderName/H2/H2.txt", "id": "subject-h2", "title": "...",
      "subject": "Subject Name", "description": "..." }
  ]
}
```

- `files`/`subjectFiles`/`learnpages.src` are paths **relative to the source
  folder**; files are copied into `public/examweek-files/{subject-id}/`
  preserving their basename (paragraph files land under
  `{chapter-id}/{paragraph-id}/`).
- `learnpages[].src` ending in `.txt` is converted to a textbook learnpage
  (sections split on `#`/`##` headings, `--- title ---` separators and
  `**Paragraaf ...**` lines). `.docx` is text-extracted and chunked into
  sections of 50 paragraphs. Output goes to
  `content/subjects/{subject-id}/{id}.json` and is listed in
  `learnpages.json` — the ONLY learnpages shown on `/toetsweek2` (old
  subject JSON content is intentionally excluded).
- `learnset` is optional per chapter (`null` disables it); defaults to an
  "Oefensets" button → `/study-sets`.
- Every paragraph `.md` file (word lists on `term = definition` lines) is
  also converted into a **study set**: cards are written to
  `content/archive/exam-week/{subject-id}/study-sets/{set-id}.json`, a learnset
  button (`/toetsweek2/study/{set-id}`) is added to the chapter's
  `learning-sets/`, and the set opens in the full learning platform
  (flashcards, learning, MCQ, writing, test modes). Set ids are
  `{subject}-{chapter}-{paragraph}` slugs — deterministic.

## Rebuild

```bash
TW2_SRC="C:\path\to\source\folder" node scripts/build-tw2.cjs
```

`TW2_SRC` defaults to the author's local folder. The builder is
deterministic and idempotent: same spec + same source = same output.
Safe to re-run after editing specs.
