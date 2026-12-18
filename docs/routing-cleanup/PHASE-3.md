# Phase 3 — Exam Systems: Five -> One (`/exam` namespace)

**Status:** ✅ COMPLETE
**Checkpoint after:** `checkpoint/post-phase-3`

## Redesign decision (user-approved, supersedes original plan)

The original plan proposed `/toetsweek` as canonical. The user redirected:
the app must be **English-first**, everything exam-related lives under a
single **`/exam`** namespace, and — like `/study-sets/[id]` — **the personal
exam is the ID-addressed entity**: `/exam/[id]`. Subject content nests under
`/exam/subjects/[subjectId]/...`.

Final structure:

| Route | Purpose | Was |
|---|---|---|
| `/exam` | My exams dashboard (test_items list + plans) | `/test-planning` |
| `/exam/[id]` | Single exam detail (NEW page) | — |
| `/exam/schedule` | Exam countdown + study-moment planner | `/test-week` |
| `/exam/study-plan` | All study plans overview (NEW page) | — |
| `/exam/subjects` | Subject exam-prep catalog (test dates, chapters) | `/toetsweek2` |
| `/exam/subjects/[subjectId]/...` | Chapter/paragraph content tree | `/toetsweek2/[subjectId]/...` |
| `/exam/study/[setId]` | Study-session player for a subject set | `/toetsweek2/study/[setId]` |

Data layer unchanged: `test_items` table (migration 043), `content/archive/exam-week*`
files, `/api/examweek`, `/api/tw2-study-set`, `/api/admin/exam-content`,
`app/admin/testweek2` keep their names — route paths only were renamed
(internal identifiers are Phase 7 scope).

---

## Change 3.1 — Route moves (all via `git mv` / fs move, history preserved)

**What was there before:** five overlapping test surfaces —
`/toetsweek2` tree (real content feature), `/test-planning` (personal exams),
`/test-week` (scheduler), `/test-prep` (alias of `/[page]` + dead
`HomePageClient` landing), `/testweek/[id]` (**dead page** — fetched
`/api/testweeks/[id]`, an API route that never existed).

**What changed:**
- `app/toetsweek2/page.tsx` → `app/exam/subjects/page.tsx`
- `app/toetsweek2/[subjectId]/**` → `app/exam/subjects/[subjectId]/**`
- `app/toetsweek2/study/[setId]` → `app/exam/study/[setId]`
- `app/test-planning/page.tsx` → `app/exam/page.tsx`
- `app/test-week/page.tsx` → `app/exam/schedule/page.tsx`
- `app/test-prep/**`, `app/testweek/**`, `app/test-week/[page]` deleted
- All internal `/toetsweek2*` links rewritten to `/exam/subjects*` /
  `/exam/study/*` (sed pass over `app/exam/`).

**Why:** one English `/exam` namespace; dead routes removed.

**Revert:** `git revert` restores pages; redirects keep old links working
regardless.

---

## Change 3.2 — Redirects (`next.config.js`)

**What changed:**
- `/toetsweek2/study/:path*` → `/exam/study/:path*` (ordered BEFORE the
  subjects catch-all)
- `/toetsweek2` + `/:path*` → `/exam/subjects` + `/:path*`
- `/test-planning` → `/exam`
- `/test-week` → `/exam/schedule`; `/test-week/:path*` → `/:path*`
  (the `[page]` child was an alias of the generic content renderer)
- `/test-prep` → `/exam`; `/test-prep/:path*` → `/:path*` (same alias)
- `/testweek` + `/:path*` → `/exam` (dead page anyway)
- Legacy Dutch pairs retargeted: `toets-planning`→`exam`,
  `toetsweekvoorbereiding`→`exam`, `toetsweek`→`exam/schedule`
  (redirect destinations must be final — Next does not chain them)

**Verified live:** all old paths return 308 to correct targets; all new
routes return 200.

**Revert:** `git revert`.

---

## Change 3.3 — NEW `/exam/[id]` detail page

**What was there before:** exam cards on the dashboard were dead-ends —
edit/delete only via the list's modal; no shareable URL per exam.

**What changed:** `app/exam/[id]/page.tsx` — loads the exam from
`test_items` (remote) with `aether_tests` localStorage fallback; renders
date, countdown, type, target grade, readiness bar, study plan progress,
risk level, actual grade; delete button (cloud + local cleanup). Each card
subject on `/exam` now links to `/exam/[id]`.

**Why:** user requirement — personal exams addressable by ID like
`/study-sets/[id]`.

**Revert:** `git revert` (page is additive; list links removed with it).

---

## Change 3.4 — NEW `/exam/study-plan` overview + `/exam` sub-nav

**What changed:** `app/exam/study-plan/page.tsx` lists every generated
study plan (remote `test_items.data.plan` merged with localStorage
`aether_study_plans`), each linking to `/exam/[testId]`. `/exam` dashboard
gained a sub-nav strip linking Schedule / Study plan / Exam subjects.

**Why:** the plan data existed but had no overview surface; the sub-nav
makes the new namespace discoverable.

**Revert:** `git revert`.

---

## Change 3.5 — English-first labels + nav updates

**What changed:**
- `app/page.tsx` homepage button `/toetsweek2` → `/exam/subjects`
- `AppShell`, `MobileBottomNav`, `GuestBanner` metal-bg check:
  `/toetsweek2` → `/exam/subjects` + `/exam/study`
- `components/LaunchPageClient.tsx` card `/test-prep` → `/exam`
- `lib/features.ts` comment updated
- `en.json`: `testweek2_btn` "Toetsweek 2"→"Exam subjects",
  `testweek2_title`→"Exam prep — what to learn", `tw2_admin_*` strings
  de-Dutched. `nl.json` untouched (correctly Dutch).

**Known leftovers (Phase 7 scope):** i18n KEYS still named `testweek2_*`/
`tw2_*`/`testweek_*`, `lib/testweek2.ts`, `/api/examweek`,
`/api/tw2-study-set`, `content/archive/exam-week*`, `public/examweek-files`,
`HomePageClient`/`TestWeekWizard` components (now unreferenced —
`/api/testweeks` never existed), `test_weeks`/`test_week_subjects` tables
(migration 003, unused by any live route).

**Revert:** `git revert`.
