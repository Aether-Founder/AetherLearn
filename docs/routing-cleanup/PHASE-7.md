# Phase 7 — Naming Consistency Sweep & Merge

**Status:** planned — final phase, mostly verification + small fixes.
**Checkpoint after:** `checkpoint/post-phase-7`, then merge to `main`.

---

## Change 7.1 — Language consistency

**What was there before:** mixed-language routes — English everywhere except
`/toetsweek2` (Dutch), `/error-log` (English path, Dutch nav key
`foutenlogboek`), `/agenda` (used by both languages).

**What changed:** when the toetsweek2 feature flag graduates, rename
`/toetsweek2` -> `/toetsweek` with a redirect. `/error-log` stays (path is
English, UI is translated — consistent enough).

**Why:** one naming language prevents the `/testweek`/`/test-week` class of
bugs permanently.

---

## Change 7.2 — Remove stray files

**What was there before:** `components/AppShell.tsx.backup` exists in the
repo — a `.backup` file inside `components/`.

**What changed:** delete it (or move to `docs/archive/` if it has reference
value — verify nothing imports it first).

**Why:** backup files in source dirs confuse searches and can be imported
by accident.

---

## Change 7.3 — Final verification sweep

- [ ] `grep -rn "app/.*page.tsx"` route list vs `next.config.js redirects()` — every removed route has a redirect
- [ ] No `.backup`/`.old`/`.orig` files under `app/` or `components/`
- [ ] `npm run typecheck` clean, `npm run lint` 0 errors
- [ ] Manual click-through: every OLD url redirects correctly, every NEW page loads
- [ ] `docs/DB_RECONCILIATION.md` updated if any table references changed (Phase 2.6)
- [ ] This file's change log fully populated

## Merge

- [ ] Merge `feature/routing-cleanup` -> `main` (fast-forward or merge commit)
- [ ] Tag `checkpoint/routing-cleanup-complete`
- [ ] Delete `feature/routing-cleanup` branch after merge verified
