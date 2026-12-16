# Phase 3 — Test / Exam Systems: Five -> One

**Status:** planned — step 3.1 is safe (pure rename); 3.2–3.4 need product
decisions before code changes.
**Checkpoint after:** `checkpoint/post-phase-3`

Canonical candidate: `/toetsweek2` (richest, newest, feature-flagged).
Rename to `/toetsweek` when the flag graduates to permanent.

---

## Change 3.1 — Kill the `/testweek` vs `/test-week` collision

**What was there before:** two routes one letter apart doing similar things:
- `/test-week` + `/test-week/[page]` — client page, exam countdown +
  study-moment planner (`Exam`, `StudyMoment` types)
- `/testweek/[id]` — separate implementation (202 lines)

**What changed:** pick `/test-week` as canonical; `redirects()` maps
`/testweek/:id` -> `/test-week/:id`; `app/testweek/` deleted after
verification. Any functional gaps in `/test-week/[id]` are ported first.

**Why:** near-identical route names are a maintenance trap — easy to edit
the wrong one, confusing for users and search engines.

**Revert:** `git revert`.

---

## Change 3.2 — `/test-planning` decision

**What was there before:** `/test-planning` — simple upcoming-test list with
auto-generated study plan; now cloud-synced to `test_items` (migration 043,
commit `6f5d783`). Agenda also renders these tests as events from
`aether_tests` localStorage.

**What changed (DECISION NEEDED):** either
(a) keep `/test-planning` as the lightweight planner and link it from
`/toetsweek2`, or
(b) redirect `/test-planning` -> `/toetsweek2` and migrate `test_items`
data into the canonical system's schema.

**Why:** five test surfaces fragment the feature; user data exists in
`test_items` so the choice affects a real migration.

---

## Change 3.3 — `/test-prep` decision

**What was there before:** `/test-prep` + `/test-prep/[page]` — server
component loading `getContentFiles()` and rendering `HomePageClient`;
content-driven prep pages.

**What changed (DECISION NEEDED):** fold under `/toetsweek2/...` structure
or redirect to it. Depends on whether its content files overlap the
toetsweek2 content pipeline.

---

## Change 3.4 — `/test-week` remainder decision

**What was there before:** after 3.1, `/test-week` + `/test-week/[page]`
remain — exam list, study moments, mastery/confidence tracking.

**What changed (DECISION NEEDED):** merge study-moment logic into
`/toetsweek2` (which already has per-subject/chapter/paragraph depth) or
keep `/test-week` as the "exam scheduler" and clearly differentiate nav
labels: *Exam planning* vs *Toetsweek browsing*.

**Why:** the end state should be ONE test feature area, not five routes
with overlapping purposes.
