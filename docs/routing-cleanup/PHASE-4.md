# Phase 4 — Quiz / Study-Mode Surfaces

**Status:** ✅ COMPLETE — 4.1 + 4.2 done
**Checkpoint after:** `checkpoint/post-phase-4`

---

## Change 4.1 — Merge `/daily-quiz` + `/quiz/daily` — ✅ DONE

**Redesign decision (user-approved, supersedes original plan):** the
original plan picked `/quiz/daily` as canonical. The user preferred
**`/daily-quiz`** — reasoning: there is only ONE quiz type, so a `/quiz/`
namespace is unnecessary; and quiz already exists as a study mode inside
`/study/[deck_id]/[mode]` (`mcq`, `write`, `test`).

**What was there before:**
- `/daily-quiz` (137 lines) — study-set picker linking to
  `/study-sets/[id]` (the flipper, not a quiz mode)
- `/quiz/daily` (806 lines) — the real quiz engine: curated
  `daily_quiz_questions` (8 types), `daily_quiz_sessions` scoring,
  confidence/hint/time tracking, auto error-logging to `error_log`

**What changed:**
- `/daily-quiz` now hosts the full engine (ported from `/quiz/daily`)
  PLUS a "Quiz a study set" grid on the landing view. Set cards link to
  `/study/[id]/test` (the quiz study mode) for remote sets, falling back
  to `/study-sets/[id]` for local-only sets that have no `study_sets` row.
- `/quiz/daily` + `/quiz/:path*` → 301 redirect to `/daily-quiz`;
  `app/quiz/` deleted. The `/quiz/` namespace is gone.
- References updated: `app/statistics/page.tsx`, `app/today/page.tsx`
  now link `/daily-quiz` (AppShell nav already did).
- New i18n key `quiz_sets_title` added (en + nl).

**Why:** one quiz URL; quiz-as-study-mode was already built into the
player — the picker now actually uses it.

**Verified:** `/quiz/daily` → 308 `/daily-quiz`; `/daily-quiz` → 200;
`tsc --noEmit` clean; ESLint 0 errors (2 pre-existing warnings carried
over from the engine file).

**Revert:** `git revert` (redirect keeps old links working regardless).

---

## Change 4.2 — Archive standalone practice pages — ✅ DONE

**Redesign decision (user-approved, supersedes original plan):** instead of
regrouping under tabs or a `/practice/` namespace, the user judged these
pages to have **no real benefit** — quiz features, stats, and study modes
belong on the real pages (study sets, post-study results). All four pages
were **archived, not deleted**: code moved to `archive/pages/` where it is
preserved but produces no routes.

**What was there before:** four orphaned top-level routes (no nav links —
only `/statistics` and `/today` linked to `/spaced-repetition`):
- `/active-recall` — self-test/recall engine
- `/spaced-repetition` — FSRS scheduling UI
- `/study-modes` — mode picker/launcher
- `/analytics/fsrs` — FSRS statistics page (the `/analytics` dashboard
  itself stays)

**What changed:**
- `git mv` all four `page.tsx` files to `archive/pages/{active-recall,
  spaced-repetition, study-modes, analytics-fsrs}/` — history preserved,
  code recoverable, zero routes emitted.
- Redirects: `/active-recall*` + `/spaced-repetition*` → `/daily-quiz`
  (quiz features live there now), `/study-modes*` → `/study-sets`
  (study modes live inside the study player `/study/[id]/[mode]`),
  `/analytics/fsrs` → `/analytics`.
- Live links updated: `/statistics` and `/today` now link `/daily-quiz`.
- Legacy Dutch pair retargeted: `studie-modi` → `/study-sets`.

**Why:** one less layer of duplicate surfaces; the functionality the user
actually needs (quiz modes, stats) lives where the content lives.

**Verified:** all four old paths 308 to targets; `/analytics` still 200;
`tsc --noEmit` clean (archived files still compile).

**Revert:** `git revert` — or copy pages back from `archive/pages/` into
`app/` to restore any route individually.

**Future note:** if FSRS review or recall practice is wanted later, the
archived code is the starting point — integrate it into `/study-sets/[id]`
post-study flow or `/analytics` rather than resurrecting top-level routes.
