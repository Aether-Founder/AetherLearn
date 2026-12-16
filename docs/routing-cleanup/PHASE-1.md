# Phase 1 — Dead / Demo / Dev-Only Routes

**Status:** ✅ DONE
**Checkpoint:** `checkpoint/post-phase-1`

> **Correction during implementation:** `/artisan` was KEPT, not gated.
> Investigation showed it is the user-facing "upload document → study deck"
> feature — it queries `artisan_queue` filtered by `user_id` (own uploads
> only) with realtime updates. `/admin/artisan` is the separate admin queue
> monitor. Gating it would have broken a real feature. See Change 1.3 below.

---

## Change 1.1 — Delete `/binas-preview` — ✅ DONE

**What was there before:** `app/binas-preview/page.tsx` — a page whose own
code comment says *"TEMPORARY preview route used to verify the Binas viewer.
Deleted after QA."* It renders `<BinasViewer />` at a public URL.

**What changed:** `git rm -r app/binas-preview` — file and directory deleted;
`/binas-preview` now 404s. No inbound links existed.

**Why:** leftover QA scaffolding exposed as a public route. The real viewer
lives at `/subjects/scheikunde/binas`.

**Revert:** `git revert <commit>` restores the file.

---

## Change 1.2 — Delete `/molten-metal` — ✅ DONE

**What was there before:** `app/molten-metal/page.tsx` (44 lines) — a
full-screen animated "molten metal" shader background with a config object.
No learning functionality; reads like a component showcase/easter egg.

**What changed:** `git rm -r app/molten-metal` — page deleted; route 404s.
The `components/MoltenMetal.tsx` component itself was KEPT — it is the
homepage background (`app/page.tsx:454`) and used by `ToetsweekMetalBg`.

**Why:** not a product feature; shipping demo pages undermines the
professional surface.

**Revert:** `git revert <commit>`.

---

## Change 1.3 — `/artisan` — ❌ KEPT (plan corrected)

**What was there before:** `app/artisan/page.tsx` — assumed to be a
user-facing queue monitor. Investigation showed it is actually the
**document-upload feature**: drag-drop PDF/image/DOCX -> `artisan_queue` ->
local daemon -> generated study deck. Queue queries are filtered
`.eq('user_id', user.id)` — users only ever see their own uploads.
`/admin/artisan` is a separate admin monitor. Dashboard links to `/artisan`
as a real feature (`DashboardOverview.tsx:748,1167`) and the navbar exposes
it (`useNavbarPreferences.ts:75`).

**What changed:** nothing — route kept as-is.

**Why:** gating it would break the upload-to-deck pipeline for students.

**Follow-up (optional, not done):** the page mixes upload UI + queue list;
could be renamed `/upload` or `/create/from-file` in a later IA pass for
clearer naming — deferred to Phase 7 naming sweep.

---

## Change 1.4 — Gate `/[page]/ai` and `/[page]/raw` — ✅ DONE

**What was there before:** `app/[page]/ai/page.tsx` and
`app/[page]/raw/page.tsx` — debug/dev renderers for AI output and raw
content JSON, publicly reachable under any page slug (path traversal was
fixed earlier, but the routes themselves are dev tools).

**What changed:** both server components now check the admin session cookie
(`isValidAdminSession` from `lib/admin-auth`) and call `notFound()` unless
`NODE_ENV === 'development'` or a valid admin session exists. Regular
production visitors get a 404; admins and local dev keep access.

**Why:** internal debugging surfaces should not be public in production.

**Revert:** `git revert <commit>`.
