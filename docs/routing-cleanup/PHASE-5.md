# Phase 5 — Analytics & Progress Cluster

**Status:** 🔄 IN PROGRESS — 5.1–5.3 done (outcome differed from plan);
5.4 decision pending; 5.5 pending 5.4
**Checkpoint after:** `checkpoint/post-phase-5`

---

## Change 5.1 + 5.2 + 5.3 — Mock pages archived, `/statistics` canonical — ✅ DONE

**What was there before (verified):**
- `/statistics` (462 lines) — REAL: Supabase-backed (`study_sessions`,
  streaks, weekly minutes, subject progress, due reviews/errors)
- `/analytics` (136 lines) — MOCK: hardcoded day values and subject names
  (Biologie/Engels/Scheikunde literals), no data wiring — a demo
- `/graph` (169 lines) — MOCK/demo: hardcoded concept-graph `NODES`
  prototype

**What changed (user-approved):**
- `app/analytics/page.tsx` → `archive/pages/analytics/page.tsx`
- `app/graph/page.tsx` → `archive/pages/graph/page.tsx`
- Redirects: `/analytics`, `/analytics/:path*`, `/graph`,
  `/graph/:path*`, `/analytics/fsrs` → `/statistics`
- Nav fixes: `MobileBottomNav` stats slot `/analytics`→`/statistics`
  (`nav_statistics` label); `MobileNavigation` duplicate `/analytics`
  entry removed (it already had `/statistics`)
- Bonus fix: `/study` had NO index page (player is `/study/[deck_id]/[mode]`)
  — exact-match redirect `/study` → `/study-sets` added; `/:path*` NOT
  redirected so the player keeps working

**Why:** two of the four "analytics" surfaces were fabricated demos —
archiving (not deleting) preserves them for a future real charts build.
`/statistics` was already the real page; plan's guess of `/analytics` as
canonical was wrong.

**Verified:** all old paths 308 → `/statistics`; `/study/abc/test` still
200 (player unaffected); `tsc --noEmit` clean. Dev server restarted —
`next.config.js` changes require it.

**Revert:** `git revert`.

---

## Change 5.4 — `/dashboard` vs `/` canonical home — ⏳ DECISION PENDING

**What was there before:** `/` (app/page.tsx), `/dashboard` (view toggle
full/minimal), `/landing` (marketing). Three entry surfaces.

**What changed:** TBD — decide canonical logged-in home.

**Why:** three "home" pages is the most visible duplication in the app.

---

## Change 5.5 — `/today` stays, gets linked

**What was there before:** `/today` (507 lines) — daily briefing; cloud-backed.

**What changed:** pending 5.4 — ensure canonical home links to `/today`.

**Why:** distinct purpose (daily actionable briefing) — keep, just connect.
