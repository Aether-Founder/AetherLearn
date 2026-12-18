# Roadmap Phase 03 — Deliver reviewed learning content

Status: ✅ DONE (2026-12-18) — branch `main`, tag `checkpoint/roadmap-phase-03`

Scope decisions (owner):
- Artisan worker runs on the owner's laptop via Supabase queue; owner
  reviews and publishes results **manually** — no in-app AI review gate.
- No AI features in the app except Artisan. LLM provider choice irrelevant
  (owner supplies processing locally).
- Pricing: completely free — no billing code.
- Launch books: *Shoe Dog*, *Atomic Habits*, *Steve Jobs* (Isaacson) —
  **kept as placeholders for now** (see below).

## 3.1 Official content flag

- Migration `046_official_content_flag.sql`: `is_official` on
  `study_sets` + `books` (partial indexes). Applied via SQL Editor.
- Book → study-set linking already existed (`source_type='book'`,
  `source_book_id`, `source_chapters`, `source_language` — migration 034).
- Content model per owner: "new book content types — books can also have
  study sets, also summaries." Existing infra covers this: `books` table
  + `content/books/<slug>/{book,content}.json` + `content/book-learning-sets/`
  + `/books/[slug]/{read,study,learn}` modes + `learningModes` flags.

## 3.2 Artisan worker (reliability)

Existing pipeline (claim → download → purge → manual process → deliver)
was already built; this phase added the missing lifecycle:

- `artisan-daemon/src/jobs.ts` + CLI commands:
  - `jobs [limit]` — queue status + local inbox files awaiting processing
  - `processing <id|prefix|file>` — mark downloaded job as being worked on
  - `retry <ref|--all>` — requeue failed jobs (`retry_count+1`) to pending
- README documents the full manual workflow.
- Verified: `tsc` clean, `jobs` runs against the live queue.

## 3.3 Pilot collection — PLACEHOLDERS

Launch titles decided: *Shoe Dog* (Phil Knight), *Atomic Habits*
(James Clear), *Steve Jobs* biography (Walter Isaacson).

| Book | Status |
|---|---|
| Atomic Habits | ✅ content exists (`content/books/atomic-habits` + `-custom`, `book-learning-sets/atomic-habits.json`) |
| Shoe Dog | ⏳ **PLACEHOLDER** — no `content/books/shoe-dog/` yet |
| Steve Jobs (Isaacson) | ⏳ **PLACEHOLDER** — no `content/books/steve-jobs/` yet |

**Placeholder plan (owner-approved):** books stay as placeholders; content
to be produced later via the Artisan flow (upload → local AI processing →
`deliver`) or manual authoring. When ready, each book needs:
`content/books/<slug>/book.json` + `content.json` (catalog entry +
chapters/pages) and optionally `content/book-learning-sets/<slug>.json`
for the card package, then a `books` row (`status='published'`,
`is_official=true` once migration 046 is applied).

## Manual steps remaining

- Run `supabase/migrations/046_official_content_flag.sql` and
  `047_fix_clone_study_set.sql` in the SQL Editor (047 belongs to Phase 02
  but ships in the same batch).
- Create storage buckets manually: `avatars` (public),
  `artisan-inbox` (private), `bronnen` (public).
