# Books, Study Sets & Platform Seams

Phase: post-roadmap hardening (production readiness for books + account data + future billing/AI).

## Decisions

### Book content storage: repo JSON (chosen) over Supabase

Book *content* (chapters, summaries, `content.json`) lives in `content/books/{slug}/`
as versioned JSON files. Rationale:

- Admin authors books **via code** — git gives review, history, rollback for free.
- No DB content-sync problem; deploy = git push.
- Fast, cacheable, works offline; no row-size/RLS concerns for large chapter text.

Supabase `public.books` holds **catalog metadata only** (title, author, slug,
languages, reading times, cover config, collections, status) — needed for
`user_book_progress`, `user_saved_books`, `book_highlights`, `book_notes` FKs.

**Authoring flow:** add/edit `content/books/{slug}/book.json` + `content.json` →
commit → run the catalog sync (below) so progress/highlights can reference the book.

### Catalog sync

`POST /api/admin/books/sync` (admin session required) upserts every
`content/books/*/book.json` into `public.books` keyed on `slug`.

Requires `SUPABASE_SERVICE_ROLE_KEY` in env (service role bypasses the
admin-only RLS policy on `books`). Until the key is set the route returns 503.

**No service key available yet** (`.env_for_vercel` holds a placeholder), so a
SQL seed was generated instead: `supabase/seeds/books_catalog_seed.sql` — run it
once in the SQL Editor to populate all 13 books (idempotent upsert on slug).

`app/books/[slug]` resolves `slug → books.id` before querying
`user_book_progress` (previously passed the slug into a UUID FK — silently broken).

### Content format per book

- `book.json` — catalog metadata (title, author, languages, formats, cover…).
- `content.json` — chapters; each chapter has `summaries` keyed by language
  (`en`, `nl`, … optional) × format (`concise`, `detailed`). The read page
  detects available languages from these keys — add a language by adding its
  summaries to the JSON, no code change needed.

### Highlights & sticky notes (read page)

`/books/[slug]/read` has a selection-highlight popover (5 colors + optional
note) and a slide-over panel for highlights + free-form sticky notes per
chapter/book. Persisted per-user in `book_highlights` / `book_notes` via
`lib/books/annotations.ts`; requires sign-in (RLS: own rows only). Visual marks
are applied to the DOM as `<mark>` scoped per chapter; selections spanning
markup still save but may not render a mark (listed in panel regardless).

### Study sets: Supabase is authoritative per account

- `fetchSupabaseLearningSets()` now filters `study_sets.user_id = current user`.
  Previously it fetched **all RLS-visible sets**, mixing other users' public sets
  into "my sets". Guests get localStorage only.
- `createSupabaseLearningSet()` returns early for guests (`user_id` is NOT NULL);
  signed-in users persist to `study_sets` + `flashcards` as before.
- localStorage (`aether_learning_sets`) remains an offline-first cache/fallback,
  merged with remote on load — remote wins on id collision.

## Architecture seams for future billing + AI

- `lib/entitlements.ts` — `PlanId` (`free`|`pro`), `PLAN_LIMITS`,
  `canAccess(feature, userId)`. Everyone is `free` today; when subscriptions land,
  only `getPlan()` changes.
- `lib/ai/provider.ts` — `AIProvider` interface + `getAIProvider()` selected by
  `AI_PROVIDER` env var. Currently returns a graceful no-op provider; adding a
  backend = implement provider class + set env vars, no feature-code changes.

## Env still needed (user-side)

- `SUPABASE_SERVICE_ROLE_KEY` — admin APIs (books sync, sources upload) 503 without it.
- Migrations `046` + `047` — run in SQL Editor if not already.
- Storage buckets: `avatars` (public), `artisan-inbox` (private), `bronnen` (public).
