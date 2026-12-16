# Phase 4 — Quiz / Study-Mode Surfaces

**Status:** planned
**Checkpoint after:** `checkpoint/post-phase-4`

---

## Change 4.1 — Merge `/daily-quiz` + `/quiz/daily`

**What was there before:** two separate daily-quiz implementations:
- `/daily-quiz` (137 lines) — linked from the AppShell "more" menu
  (`{ href: '/daily-quiz' }` in `components/AppShell.tsx:468`)
- `/quiz/daily` (806 lines) — larger implementation; its error logging was
  fixed earlier to write `error_log` instead of nonexistent `foutenlogboek`

**What changed:** canonical route = `/quiz/daily`. `redirects()` maps
`/daily-quiz` -> `/quiz/daily`. Any unique logic/UI in `/daily-quiz` is
ported into `/quiz/daily` first. Nav href updated. `/daily-quiz` page
deleted after verification.

**Why:** identical feature name in two places; the 806-line version is the
more complete one.

**Revert:** `git revert` (redirect keeps old link working regardless).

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
