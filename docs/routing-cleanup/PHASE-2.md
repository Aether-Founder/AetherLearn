# Phase 2 — Study Sets: One Name, One Schema

**Status:** planned — steps 2.1–2.5 are redirects/deletes (safe);
step 2.6 is the only data migration in the whole plan (flagged, last).
**Checkpoint after:** `checkpoint/post-phase-2`

Canonical decision: **`/study-sets`** is the public name (the navbar already
labels the `decks` nav item "study sets" and points at `/study-sets`).
Canonical tables (step 2.6): `study_sets`/`flashcards`.

---

## Change 2.1 — Redirect `/decks*` -> `/study-sets*`

**What was there before:** three parallel page trees:
- `/decks` — flashcard deck browser (752 lines), tables `decks`/`cards`
- `/study-sets` — learning-set browser (113 lines), tables `study_sets`/`flashcards`
- `/create/learning-list`, `/edit/learning-list/[id]` — wrappers around
  `CreateLearningSetForm`

**What changed:** `next.config.js` `redirects()` gains:
`/decks` -> `/study-sets`, `/decks/create` -> `/study-sets/create`,
`/decks/edit/:id` -> `/study-sets/edit/:id`.

**Why:** users currently see two different "deck/set" products with
different names, schemas, and behaviors. One canonical surface.

**Revert:** remove the redirect entries; `git revert`.

---

## Change 2.2 — Delete `app/decks/**`

**What was there before:** `app/decks/page.tsx`, `app/decks/create/page.tsx`,
`app/decks/edit/[id]/page.tsx` — the `decks`/`cards` implementation.

**What changed:** pages deleted *after* 2.1 redirects verified locally.

**Why:** dead code once redirects carry traffic; keeping it invites drift.

**Revert:** `git revert` (redirects still protect old links even if pages
are restored later).

---

## Change 2.3 — Redirect `/create|edit/learning-list` -> `/study-sets`

**What was there before:** `app/create/learning-list/page.tsx` (14-line
wrapper) and `app/edit/learning-list/[id]/page.tsx` (90 lines) — a third
create/edit path for the same learning-set concept.

**What changed:** redirects to `/study-sets/create` and
`/study-sets/edit/:id`; pages deleted after verification.

**Why:** third duplicate entry point; `CreateLearningSetForm` component
itself is kept — only the routes consolidate.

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

## Change 2.6 — DATA MIGRATION (flagged, highest risk)

**What was there before:** two live schemas —
`decks`/`cards` (migration 039 superset) written by `lib/learning-sets.ts`
(`fetchSupabaseLearningSets`, `createSupabaseLearningSet`), and
`study_sets`/`flashcards` written by the decks/study-sets pages and
`lib/queries/studySets.ts`.

**What changed:** one-time migration script copies `decks`+`cards` rows into
`study_sets`+`flashcards` (id mapping preserved), then `decks`/`cards` code
paths are removed and migration 039's `decks`/`cards` tables dropped in a
later migration. Feature flag `NEXT_PUBLIC_UNIFIED_STUDY_SETS` gates the
switch so both paths work during transition.

**Why:** two schemas for one feature = permanent double-maintenance and
data split across tables.

**Risk controls:** dry-run script first (counts only), backup table
`decks_legacy_backup` created before drop, feature flag rollback = flip env
var, never run during active study sessions.

**Revert:** flag off + restore from `decks_legacy_backup`.
