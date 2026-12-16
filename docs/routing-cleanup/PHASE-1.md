# Phase 1 — Dead / Demo / Dev-Only Routes

**Status:** planned
**Risk:** none — removes or gates pages that are not real features.
**Checkpoint after:** `checkpoint/post-phase-1`

---

## Change 1.1 — Delete `/binas-preview`

**What was there before:** `app/binas-preview/page.tsx` — a page whose own
code comment says *"TEMPORARY preview route used to verify the Binas viewer.
Deleted after QA."* It renders `<BinasViewer />` at a public URL.

**What changed:** file deleted; `/binas-preview` returns 404.

**Why:** leftover QA scaffolding exposed as a public route. The real viewer
lives at `/subjects/scheikunde/binas`.

**Revert:** `git revert <commit>` restores the file.

---

## Change 1.2 — Delete `/molten-metal`

**What was there before:** `app/molten-metal/page.tsx` (44 lines) — a
full-screen animated "molten metal" shader background with a config object.
No learning functionality; reads like a component showcase/ easter egg.

**What changed:** file deleted (and any nav link to it removed if found).

**Why:** not a product feature; shipping demo pages undermines the
professional surface.

**Revert:** `git revert <commit>`.

---

## Change 1.3 — Gate `/artisan`

**What was there before:** `app/artisan/page.tsx` — user-facing page showing
the file-processing queue (`artisan_queue` table: pending/downloaded/
processing/completed/failed). An admin version already exists at
`/admin/artisan`.

**What changed:** `/artisan` redirects to `/admin/artisan` (or is wrapped in
the admin-session check). Queue management becomes admin-only.

**Why:** exposing internal job-queue state to students is not professional
and leaks processing internals.

**Revert:** `git revert <commit>`.

---

## Change 1.4 — Gate `/[page]/ai` and `/[page]/raw`

**What was there before:** `app/[page]/ai/page.tsx` and
`app/[page]/raw/page.tsx` — debug/dev renderers for AI output and raw
content JSON, publicly reachable under any page slug (path traversal was
fixed earlier, but the routes themselves are dev tools).

**What changed:** both routes return 404/redirect unless the request has a
valid admin session cookie or `NODE_ENV === 'development'`.

**Why:** internal debugging surfaces should not be public in production.

**Revert:** `git revert <commit>`.
