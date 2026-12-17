# Routing & Naming Cleanup — Implementation Plan

> **Each phase has its own file** in `docs/routing-cleanup/` documenting every
> change: what was changed, why, and what was there before. This file is the
> index + golden rules; the phase files are the detailed log.

| Phase | File | Scope |
|---|---|---|
| 0 | [PHASE-0.md](routing-cleanup/PHASE-0.md) | Safety net (done) |
| 1 | [PHASE-1.md](routing-cleanup/PHASE-1.md) | Dead/demo/dev routes |
| 2 | [PHASE-2.md](routing-cleanup/PHASE-2.md) | Study sets consolidation |
| 3 | [PHASE-3.md](routing-cleanup/PHASE-3.md) | Test systems (5 -> 1) |
| 4 | [PHASE-4.md](routing-cleanup/PHASE-4.md) | Quiz/study-mode surfaces |
| 5 | [PHASE-5.md](routing-cleanup/PHASE-5.md) | Analytics cluster |
| 6 | [PHASE-6.md](routing-cleanup/PHASE-6.md) | Content & learning paths |
| 7 | [PHASE-7.md](routing-cleanup/PHASE-7.md) | Naming sweep + merge |

Goal: one canonical name per feature, one table pair per data type, legacy
routes become redirects. Every change is a separate commit, reversible via
git, with a checkpoint tag/branch before each phase.

## Golden rules

1. **Redirects before moves.** Every renamed/removed route gets a
   `next.config.js` `redirects()` entry *in the same commit* that removes the
   old page — old links keep working forever.
2. **One commit per logical change.** Message format:
   `refactor(routes): <what> (<old> -> <new>)`.
3. **Checkpoint before each phase:**
   `git tag checkpoint/pre-phase-N` + push tags later. If a phase goes wrong:
   `git revert <commit>` or `git reset --hard checkpoint/pre-phase-N`.
4. **No data migrations until redirects prove traffic moved** (Phase 2 step 4
   is the only destructive step — it comes last).
5. **Verify locally after each phase:** `npm run dev`, visit every old URL,
   confirm redirect lands on the new page, `npm run typecheck` clean.
6. **Log every change** in the "Change log" section at the bottom of this file
   (date, commit hash, routes touched, revert command).

---

## Phase 0 — Safety net

- [ ] Tag current state: `git tag checkpoint/pre-routing-cleanup`
- [ ] Create branch `feature/routing-cleanup` off `main`
- [ ] Work happens on the branch; `main` stays untouched until the whole plan
      is verified, then merge.

## Phase 1 — Dead/demo/dev routes (zero risk)

| # | Change | Type | Reversible by |
|---|--------|------|---------------|
| 1.1 | Delete `app/binas-preview/page.tsx` | delete | `git revert` |
| 1.2 | Delete `app/molten-metal/page.tsx` (+ remove nav link if any) | delete | `git revert` |
| 1.3 | Gate `/artisan` behind admin session OR redirect to `/admin/artisan` | redirect/gate | revert |
| 1.4 | Gate `/[page]/ai` and `/[page]/raw` behind admin session or `NODE_ENV=development` | gate | revert |

Checkpoint: `git tag checkpoint/post-phase-1`

## Phase 2 — Study sets: `/study-sets` canonical (redirects only first)

Canonical name: **study-sets**. Canonical tables (final step): `study_sets`/`flashcards`.

| # | Change | Type |
|---|--------|------|
| 2.1 | `redirects()`: `/decks` -> `/study-sets`, `/decks/create` -> `/study-sets/create`, `/decks/edit/:id` -> `/study-sets/edit/:id` | config |
| 2.2 | Delete `app/decks/**` pages after 2.1 verified | delete |
| 2.3 | `redirects()`: `/create/learning-list` -> `/study-sets/create`, `/edit/learning-list/:id` -> `/study-sets/edit/:id` | config |
| 2.4 | Delete `app/create/learning-list`, `app/edit/learning-list` | delete |
| 2.5 | Decide player URL: keep `/study/[deck_id]/[mode]` OR move under `/study-sets/[id]/study/[mode]` — pick ONE, redirect the other | redirect |
| 2.6 | **DATA (last, flagged):** migrate `decks`/`cards` rows -> `study_sets`/`flashcards`; remove `lib/learning-sets.ts` decks/cards path; update `fetchSupabaseLearningSets` callers. Feature-flag during transition. | migration |

Checkpoint: `git tag checkpoint/post-phase-2`

## Phase 3 — Test systems: five -> one

Canonical: `/toetsweek2` (rename to `/toetsweek` when feature flag graduates).

| # | Change | Type |
|---|--------|------|
| 3.1 | Rename `/testweek/[id]` -> `/test-week/[id]` content OR merge; first kill the one-letter collision: pick `/test-week` as canonical, redirect `/testweek/:id` -> `/test-week/:id`, delete `app/testweek/` | redirect+delete |
| 3.2 | Evaluate `/test-planning` (now cloud-synced via `test_items`): redirect to `/toetsweek` OR keep as standalone planner — DECISION NEEDED | decision |
| 3.3 | Evaluate `/test-prep` + `/test-prep/[page]`: fold under `/toetsweek/...` or redirect | decision |
| 3.4 | Evaluate `/test-week` remaining pages: merge study-moment logic into `/toetsweek` or keep | decision |

Checkpoint: `git tag checkpoint/post-phase-3`

## Phase 4 — Quiz surfaces

| # | Change | Type |
|---|--------|------|
| 4.1 | Merge `/daily-quiz` + `/quiz/daily`: canonical `/quiz/daily`; redirect `/daily-quiz` -> `/quiz/daily`; port unique logic; update nav (`AppShell` href `/daily-quiz` -> `/quiz/daily`) | merge |
| 4.2 | Regroup `/active-recall`, `/spaced-repetition`, `/study-modes`, `/analytics/fsrs` under a shared namespace (`/practice/*` or tabs inside `/study-modes`) — naming/nav cleanup, NOT deletion | restructure |

Checkpoint: `git tag checkpoint/post-phase-4`

## Phase 5 — Analytics cluster

| # | Change | Type |
|---|--------|------|
| 5.1 | `/statistics` -> redirect `/analytics`; delete page after verify | redirect+delete |
| 5.2 | Verify `/analytics` isn't rendering mock data (source showed literal metric values — confirm or wire real queries) | fix |
| 5.3 | `/graph`: decide real feature vs demo -> fold into `/analytics` tab or remove | decision |
| 5.4 | `/dashboard` vs `/`: pick canonical home, redirect the other | redirect |
| 5.5 | `/today`: keep (daily briefing is distinct) — ensure dashboard links to it | link |

Checkpoint: `git tag checkpoint/post-phase-5`

## Phase 6 — Content & learning paths

| # | Change | Type |
|---|--------|------|
| 6.1 | Unify `/learn/[subjectId]/[pageId]` and `/[page]`: pick canonical lesson URL, redirect the other | redirect |
| 6.2 | `/lesson-notes` -> rename `/my-notes` or merge into `/notes` as a view; redirect old path | rename |
| 6.3 | `/library` vs `/books`: verify distinct purpose; merge or clarify nav labels | decision |
| 6.4 | `/subjects/scheikunde/binas`: keep (one-off); optionally alias `/binas` | optional |

Checkpoint: `git tag checkpoint/post-phase-6`

## Phase 7 — Naming consistency sweep

- [ ] Route language: English canonical; redirect `/toetsweek2` -> `/toetsweek` when flag graduates; `/error-log` stays (nav label already translated)
- [ ] `/calendar` -> `/agenda` redirect already shipped ✅
- [ ] Final grep: no duplicate route segments, no `.backup` files in app/ (`AppShell.tsx.backup` exists — remove)
- [ ] Update `docs/DB_RECONCILIATION.md` + this file's change log

Checkpoint: `git tag checkpoint/post-phase-7` → merge `feature/routing-cleanup` to `main`

---

## Revert runbook

| Situation | Command |
|---|---|
| Single change bad | `git revert <commit-hash>` |
| Whole phase bad | `git reset --hard checkpoint/pre-phase-N` (on the feature branch) |
| Everything bad | `git checkout main` — main was never touched |
| Redirect wrong | edit `next.config.js`, commit fix — redirects are data, not code |

## Change log

| Date | Phase | Commit | Routes | Revert |
|---|---|---|---|---|
| — | plan created | (this commit) | — | — |
| 2026-12-15 | P1 | `04bedc4` | `/binas-preview`, `/molten-metal` deleted; `/[page]/ai`, `/[page]/raw` gated | `git revert 04bedc4` |
| 2026-12-15 | P2.1–2.4 | `caa83b0` | `/decks*`, `/create/learning-list*`, `/edit/learning-list*` → redirects to `/study-sets*`; `app/decks/**` deleted | `git revert caa83b0` |
| 2026-12-17 | P2.6 | `3435d91` | data layer: `decks`/`cards` → `study_sets`/`flashcards` (migration 045, tables kept); artisan deliver → `/api/admin/artisan/deliver` | `git revert 3435d91` |
| 2026-12-17 | P3 | `75cae50` | `/toetsweek2*`→`/exam/subjects*`, `/test-planning`→`/exam`, `/test-week`→`/exam/schedule`; NEW `/exam/[id]`, `/exam/study-plan`; deleted `/test-prep`, `/testweek` | `git revert 75cae50` |
| 2026-12-17 | P4.1 | `6f71659` | `/quiz/daily` engine merged into `/daily-quiz` (+ study-set quiz grid → `/study/[id]/test`); `/quiz/*` deleted, redirects added | `git revert 6f71659` |
| 2026-12-17 | P4.2 | `b8912da` | `/active-recall`, `/spaced-repetition`, `/study-modes`, `/analytics/fsrs` archived to `archive/pages/` + redirects | `git revert b8912da` |
| 2026-12-17 | P5.1–5.3 | (this commit) | `/analytics`, `/graph` (mock data) archived → `/statistics`; `/study` → `/study-sets`; nav dedup | `git revert` |
| 2026-12-17 | P5.4–5.5 | (this commit) | `/` → smart redirect (authed→`/dashboard`, guest→`/landing`); old homepage → `archive/pages/home-classic/`; `/dashboard` guest guard; logo/auth-redirect retargeted; `/today` linked from both dashboards | `git revert` |
| 2026-12-17 | P6.1 | (this commit) | `/learn/:sid/:pid` → `/subjects/:sid/:pid`; `app/learn/` deleted; `subjectHasLearnPage` fallback added to chapter route (all subject learn pages now resolve); link sources retargeted | `git revert` |
| 2026-12-17 | P6.2 | (this commit) | `/lesson-notes` → `archive/pages/lesson-notes/` + redirect → `/notes`; journaling revival idea → `docs/feature-planning/01` §2.9 | `git revert` |
| 2026-12-17 | P6.3 | (this commit) | `/library` (public set marketplace) → `/study-sets/explore`; explore link added on `/study-sets`; i18n updated | `git revert` |
| 2026-12-17 | P6.4 | (this commit) | `/subjects/scheikunde/binas` → `/binas` (subject-agnostic viewer promoted to top-level) | `git revert` |
| 2026-12-17 | P7 | (this commit) | `/admin/testweek2` → `/admin/exam-content`; `AppShell.tsx.backup` deleted; orphaned `HomePageClient`/`TestWeekWizard` → `archive/components/`; `DB_RECONCILIATION.md` item 4 marked resolved; `/toetsweek2`→`/toetsweek` deferred (flag still on) | `git revert` |
