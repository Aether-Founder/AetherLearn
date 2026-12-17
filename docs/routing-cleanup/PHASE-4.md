# Phase 4 — Quiz / Study-Mode Surfaces

**Status:** 🔄 IN PROGRESS — 4.1 done; 4.2 pending decision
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

## Change 4.2 — Regroup practice surfaces (no deletion)

**What was there before:** four top-level routes that are related but
differently-purposed:
- `/active-recall` — self-test/recall engine
- `/spaced-repetition` — FSRS scheduling UI
- `/study-modes` — mode picker/launcher
- `/analytics/fsrs` — FSRS statistics (already correctly nested)

**What changed:** NOT consolidation — these are distinct features. The fix
is information architecture: either move them under a shared namespace
(`/practice/active-recall`, `/practice/spaced-repetition`,
`/practice/modes`) with redirects, or present them as tabs inside
`/study-modes`. **Decision needed on which IA the product wants.**

**Why:** five scattered quiz-ish routes at top level look unprofessional
and undiscoverable; grouping clarifies the mental model.

**Revert:** `git revert`.
