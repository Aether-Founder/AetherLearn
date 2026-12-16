# Phase 5 — Analytics & Progress Cluster

**Status:** planned — step 5.2 requires verification first (possible mock data).
**Checkpoint after:** `checkpoint/post-phase-5`

---

## Change 5.1 — `/statistics` -> `/analytics`

**What was there before:** `/statistics` (462 lines) — Supabase-backed stats
page querying `study_sessions`, `subjects`, etc. `/analytics` (separate
page) — dashboard-style metrics.

**What changed:** verify which page has the fuller implementation; make it
canonical at `/analytics`; redirect `/statistics` -> `/analytics`; delete
the loser after verification.

**Why:** two stats pages split the same data; users shouldn't have to guess
which is "the" statistics page.

**Revert:** `git revert`.

---

## Change 5.2 — Verify `/analytics` is not mock data

**What was there before:** `app/analytics/page.tsx` source contained
literal-looking metric values (e.g. streak hardcoded as `12` in a metrics
array alongside translation keys). Needs verification whether those are
fallbacks or the actual rendered data.

**What changed:** if mock/hardcoded — wire to real queries (streaks already
sync via `fetchCloudStreak`, sessions via `study_sessions`). If real —
document and close.

**Why:** shipping fabricated stats to students would be a trust problem.

---

## Change 5.3 — `/graph` decision

**What was there before:** `/graph` (169 lines) — concept-graph node viewer
(`NODES` array with concepts like "energie"), badge "graph_badge".

**What changed (DECISION NEEDED):** if it's a real feature -> move under
`/analytics` as a tab or `/subjects/graph`; if demo -> delete with redirect
stub only if inbound links exist.

---

## Change 5.4 — `/dashboard` vs `/` canonical home

**What was there before:** `/` (app/page.tsx), `/dashboard` (view toggle
full/minimal in localStorage), `/landing` (marketing). Three entry
surfaces.

**What changed:** decide canonical logged-in home (`/dashboard` likely,
with `/` redirecting authenticated users there and showing `/landing` to
anonymous). Redirects for the losers.

**Why:** three "home" pages is the most visible duplication in the app.

**Revert:** `git revert`.

---

## Change 5.5 — `/today` stays, gets linked

**What was there before:** `/today` (507 lines) — daily briefing aggregating
subjects/homework/tests; cloud-backed.

**What changed:** no route change — ensure `/dashboard` (post-5.4) links to
`/today` prominently so it isn't orphaned.

**Why:** distinct purpose (daily actionable briefing) — keep, just connect.
