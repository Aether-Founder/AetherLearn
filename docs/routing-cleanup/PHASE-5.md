# Phase 5 — Analytics & Progress Cluster

**Status:** ✅ DONE — 5.1–5.5 complete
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

## Change 5.4 — `/dashboard` canonical logged-in home — ✅ DONE

**What was there before:** `/` (app/page.tsx, 739-line subject-browser
homepage), `/dashboard` (full/minimal view toggle), `/landing` (marketing).
Three entry surfaces. `/` already redirected guests → `/landing`.

**Decision (user-approved, Option A):** professional SaaS split —
`/dashboard` = logged-in home, `/` = smart entry redirect,
`/landing` = guest marketing.

**What changed:**
- `app/page.tsx` → 23-line redirect shell: authed → `/dashboard`,
  guest → `/landing` (same `useUser` pattern as before)
- Old homepage preserved at `archive/pages/home-classic/page.tsx`
  (subject chips, stats, hidden-subject prefs, `GradeOnboardingModal`
  — modal also lives on `/subjects`, so onboarding is not lost)
- `app/dashboard/page.tsx` → added guest guard (`useUser`): guests
  hitting `/dashboard` directly redirect to `/landing`
- `components/AppShell.tsx` → logo `href="/"` → `"/dashboard"` (×2,
  desktop + mobile) — AppShell is authed chrome, skips redirect hop
- `app/(auth)/login|register` → `useRedirectIfAuthenticated('/dashboard')`
- `middleware.ts` → logged-in users on auth pages redirect `/` → `/dashboard`
- Footer, `not-found`, `/exam/subjects` back-links keep `href="/"` —
  correct, since `/` smart-routes by auth state

**Why:** one canonical home per audience; `/` remains the universal
entry that routes correctly for both.

**Verified:** `/`, `/dashboard`, `/today`, `/landing` all 200;
`tsc --noEmit` clean; ESLint 0 errors.

**Revert:** `git revert`.

---

## Change 5.5 — `/today` stays, gets linked — ✅ DONE

**What was there before:** `/today` (507 lines) — daily briefing;
cloud-backed. **Nothing in the app linked to it** (grep-verified).

**What changed:**
- `DashboardOverview` quick-actions: added `/today` link first in the
  list (`today_title` i18n key — "Today"/"Vandaag")
- `MinimalDashboard`: added `/today` outline button between
  "Start learning" and "Daily quiz" (`CalendarDays` icon)

**Why:** distinct purpose (daily actionable briefing) — keep, now
reachable from the canonical home in both dashboard views.

**Verified:** `/today` 200; typecheck/lint clean.

**Revert:** `git revert`.
