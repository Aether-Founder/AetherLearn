# Phase 2 — Study Sets: One Name, One Schema

**Status:** ✅ COMPLETE — 2.1–2.6 done (2.6 staged: code repointed + data
migration SQL written; table drop deferred to a later decision)
**Checkpoint after:** `checkpoint/post-phase-2`

Canonical decision: **`/study-sets`** is the public name (the navbar already
labels the `decks` nav item "study sets" and points at `/study-sets`).
Canonical tables (step 2.6): `study_sets`/`flashcards`.

---

## Change 2.1 — Redirect `/decks*` -> `/study-sets*` — ✅ DONE

**What was there before:** three parallel page trees:
- `/decks` — flashcard deck browser (752 lines), tables `decks`/`cards`
- `/study-sets` — learning-set browser (113 lines), tables `study_sets`/`flashcards`
- `/create/learning-list`, `/edit/learning-list/[id]` — wrappers around
  `CreateLearningSetForm`

**What changed:** `next.config.js` `redirects()` gained permanent redirects
(`/decks`, `/decks/:path*` -> `/study-sets...`, `/create/learning-list*`,
`/edit/learning-list/:id`). Verified live: all return 308 to the correct
target. All internal links updated (`AppShell`, `DashboardOverview`,
`daily-quiz`, `page.tsx`, `study-sets/page.tsx` now point at
`/study-sets/create` directly).

**Why:** users currently see two different "deck/set" products with
different names, schemas, and behaviors. One canonical surface.

**Revert:** `git revert <commit>`.

---

## Change 2.2 — Delete `app/decks/**` — ✅ DONE

**What was there before:** `app/decks/page.tsx`, `app/decks/create/page.tsx`,
`app/decks/edit/[id]/page.tsx` — the `decks`/`cards` implementation.

**What changed:** `git rm -r app/decks` after redirects verified (308s
confirmed on dev server). `tsc --noEmit` clean — no broken imports.
NOTE: `lib/learning-sets.ts` (decks/cards data layer) still exists — it is
removed in step 2.6, not here.

**Why:** dead code once redirects carry traffic; keeping it invites drift.

**Revert:** `git revert` (redirects still protect old links even if pages
are restored later).

---

## Change 2.3 — Redirect `/create|edit/learning-list` -> `/study-sets` — ✅ DONE

**What was there before:** `app/create/learning-list/page.tsx` (14-line
wrapper) and `app/edit/learning-list/[id]/page.tsx` (90 lines) — a third
create/edit path for the same learning-set concept.

**What changed:** redirects added + `git rm -r` both directories.
`CreateLearningSetForm` component kept — only routes consolidated.

**Why:** third duplicate entry point.

**Revert:** `git revert`.

---

## Change 2.4 — Study player URL decision — ✅ DECIDED: Option A

**What was there before:** `/study/[deck_id]/[mode]` — the study-session
player, parameterized by deck id + mode.

**Decision (user-approved):** keep `/study/[deck_id]/[mode]` as the single
player route for both systems. No redirect, no move.

**Why:** zero breakage for existing study links/bookmarks; `/study/` is
already clean and doesn't leak which table backs it; REST purity wasn't
worth breaking every shared study link.

**What changed:** nothing in code — decision recorded only.

---

## Change 2.5 — (merged into 2.4 above; numbering kept for log continuity)

---

## Change 2.6 — DATA MIGRATION — ✅ DONE (staged)

**What was there before:** two live schemas —
`decks`/`cards` (migration 039) written by `lib/learning-sets.ts` and the
admin artisan page, and `study_sets`/`flashcards` (migration 001) written by
`StudySetEditorView`, `lib/queries/studySets.ts`, `/library`, and the
`/study/[deck_id]/[mode]` player. Same feature, split-brain data.

**User decision:** canonical naming is **study sets contain flashcards** —
no "deck"/"cards" naming going forward (internal variable names remain for
the Phase 7 naming sweep).

**What changed:**
1. `supabase/migrations/045_unify_study_sets.sql` — idempotent copy:
   `decks`→`study_sets` (id preserved, slug `deck-<id>`, `content_json`
   marks `migrated_from: decks`), `cards`→`flashcards` (`question`/`answer`
   fall back to legacy `front`/`back`; `order_index` backfilled;
   `source_text` preserved in `metadata`). `decks.user_id IS NULL` rows are
   skipped (`study_sets.user_id` is NOT NULL). `ON CONFLICT DO NOTHING` makes
   re-runs safe. **`decks`/`cards` tables are NOT dropped** — drop is a
   separate later decision.
2. `lib/learning-sets.ts` — `fetchSupabaseLearningSets` now reads
   `study_sets`+`flashcards` (also finally scopes the card query to the
   user's set ids); `createSupabaseLearningSet` writes
   `study_sets`+`flashcards`. LocalStorage merge behavior unchanged.
3. `app/admin/artisan/page.tsx` + new `app/api/admin/artisan/deliver` —
   the last `decks`/`cards` writer rewired to a service-role API route that
   creates the study set + flashcards server-side (also fixes the RLS
   write-denial that would have broken artisan delivery anyway).

**Deviation from plan:** no feature flag — the redirects (2.1–2.3) already
consolidated all traffic on `/study-sets`, and migration 045 is idempotent,
so the code repoint ships atomically. Rollback = revert the commit; the old
tables still exist untouched.

**Why:** one schema for one feature; progress/stats/sharing now read one
place; artisan results appear in `/study-sets/[id]` and `/study/` player.

**Revert:** `git revert <commit>` — old tables and old code path both intact.
Data written to canonical tables after the switch stays there (it IS the
canonical schema now).
