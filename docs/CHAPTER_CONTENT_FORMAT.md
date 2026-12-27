# Chapter content imports

Each JSON file describes one chapter, language, and optional study level. The
importer validates the whole batch before writing. The `book` slug identifies
an existing book or creates a new draft book.

```json
{
  "book": {
    "slug": "introductory-biology",
    "title": "Introductory Biology",
    "author": "AetherLearn",
    "subject": "Biology",
    "subject_area": "natural-sciences",
    "audience": "university"
  },
  "chapter": { "key": "cells", "title": "Cells", "order": 1 },
  "language": "en",
  "level": "",
  "summary": {
    "bullet_facts": ["Cells are the basic units of living organisms."],
    "key_takeaways": ["Cell membranes regulate movement of substances."],
    "audio_url": null
  },
  "concepts": [{ "term": "Cell membrane", "definition": "A barrier surrounding a cell." }],
  "mcqs": [{ "question": "What surrounds a cell?", "options": ["A membrane", "A tissue"], "answer": 0, "explanation": "The membrane separates the cell from its surroundings." }],
  "true_false": [{ "statement": "Cells have membranes.", "answer": true, "explanation": "A membrane encloses the cell." }]
}
```

Apply migration `057_chapter_content.sql` before importing. Run the following
commands with `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` set in the server
environment for writes.

```sh
node scripts/upload_chapter_content.mjs path/to/chapters --dry-run
node scripts/upload_chapter_content.mjs path/to/chapters
node scripts/upload_chapter_content.mjs path/to/chapter.json --publish --study-set UUID
```

Imports default to draft. `--publish` makes the supplied chapter content
available in the catalog and publishes a draft book. `--study-set` links a
single chapter file to an existing study set so its Facts & Summary card can
appear. Supported subject areas and audiences are listed in
`lib/catalog/taxonomy.mjs`. Optional `country_code` uses two uppercase letters.
