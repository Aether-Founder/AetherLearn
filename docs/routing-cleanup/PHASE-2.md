# Phase 2 — Study Sets: One Name, One Schema

**Status:** 🔄 IN PROGRESS — 2.1–2.4 done, 2.6 pending decision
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
