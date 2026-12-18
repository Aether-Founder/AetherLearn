# Phase 7 — Naming Consistency Sweep & Merge

**Status:** ✅ DONE — sweep complete; merge pending owner confirmation.
**Checkpoint after:** `checkpoint/post-phase-7`, then merge to `main`.

---

## Change 7.1 — Language consistency — ✅ DONE (partial, flag-gated item deferred)

**What was there before:** mixed-language routes — `/toetsweek2` (Dutch),
`/error-log` (English path, translated UI), `/admin/testweek2` (Dutch
admin route).

**What changed:**
- `/admin/testweek2` → `/admin/exam-content` (page moved, admin dashboard
  link updated, 308 redirect added). Label stays "Toetsweek 2" — it
  manages that content source.
- **Deferred:** `/toetsweek2` → `/toetsweek` rename stays pending —
  `TOETSWEEK2_ENABLED = true` in `lib/features.ts`; the plan gates this
  on flag graduation. `/exam/*` already uses English routes regardless.
- `/error-log` stays per plan (path English, UI translated).

**Internal names intentionally kept** (not user-facing, churn > value):
`lib/testweek2.ts`, `/api/examweek`, `/api/admin/exam-content`,
`content/archive/exam-week*/`, i18n keys `testweek2_*`/`testweek_*`.
Documented as tech debt.

**Orphaned components archived:**
- `components/HomePageClient.tsx` → `archive/components/` (zero importers;
  referenced dead `/testweek/`, `/test-prep/` routes anyway)
- `components/TestWeekWizard.tsx` → `archive/components/` (only used by
  HomePageClient; import fixed to `./TestWeekWizard`)
- `components/AppShell.tsx.backup` deleted (7.2)

**Verified live:** `/admin/testweek2` → 308 → `/admin/exam-content`
(307 → `/admin` for guests = correct admin guard). `tsc` clean.

**Revert:** `git revert`.

---

## Change 7.3 — Final verification sweep — ✅ DONE

- [x] Route list vs redirects: every removed/moved route has a 308 in
  `next.config.js` (verified live per phase)
- [x] No `.backup`/`.old`/`.orig` files under `app/`, `components/`, `lib/`
- [x] `tsc --noEmit` clean; ESLint 0 errors (pre-existing warnings only)
- [x] Manual click-through: all old URLs 308 → new pages 200 (per-phase
  curl verification throughout)
- [x] `docs/DB_RECONCILIATION.md` updated — item 4 (dual study-set
  schemas) marked RESOLVED with commit/migration refs; migration queue
  now lists 039–045
- [x] Change log populated (this file + master `ROUTING_CLEANUP_PLAN.md`)

## Merge

- [ ] Merge `feature/routing-cleanup` → `main`
- [ ] Tag `checkpoint/routing-cleanup-complete`
- [ ] Delete `feature/routing-cleanup` branch after merge verified
