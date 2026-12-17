# Phase 6 — Content & Learning Paths

**Status:** ✅ DONE — 6.1–6.4 complete
**Checkpoint after:** `checkpoint/post-phase-6`

---

## Change 6.1 — Lesson URL consolidation: `/subjects/[sid]/[pid]` canonical — ✅ DONE

**What was there before (verified):** the same lesson page
(`JsonLessonPage` = `app/[page]/page.tsx`) was reachable at THREE URL
shapes:
- `/[page]` — flat slug; the actual renderer (+ `/ai`, `/copy`, `/raw`)
- `/learn/[subjectId]/[pageId]` — 8-line alias that **ignored subjectId**
- `/subjects/[subjectId]/[chapterId]` — dual-purpose: rendered a lesson
  only for the 10 registry pages, otherwise the chapter/paragraph browser

Most learn pages (all TOETSWEEK2 pages) are NOT in the registry, so only
`/learn/` and `/[page]` could reach them.

**Decision (user-approved, Option C):** `/subjects/{subject}/{slug}` is
canonical — lessons belong to the subject tree.

**What changed:**
- `lib/content-loader.ts` → new `subjectHasLearnPage(subjectId, pageId)`:
  case-insensitive subject-dir resolution + recursive `{pageId}.json`
  search (depth 4) — scoped to the subject folder
- `app/subjects/[subjectId]/[chapterId]/page.tsx` → when no chapter
  matches, falls back to `subjectHasLearnPage` → renders `JsonLessonPage`.
  Now ALL subject learn pages resolve, registered or not
- `next.config.js` → `/learn/:subjectId/:pageId` →
  `/subjects/:subjectId/:pageId` (308); `/learn/:subjectId` →
  `/subjects/:subjectId`; `/learn/*` → `/subjects`
- `app/learn/` deleted
- Link sources retargeted: `app/subjects/[subjectId]/page.tsx`
  (localContentPages), `lib/testweek2.ts` (learnPages urls)
- `/[page]` intentionally kept — it's the renderer component itself,
  hosts `/ai` `/copy` `/raw`, and can't be statically redirected (slug →
  subject lookup impossible in `next.config.js`). All internal links now
  emit `/subjects/...`

**Verified live:** `/learn/biologie/biologie-tw2` → 308 →
`/subjects/biologie/biologie-tw2` → 200; `/biologie-tw2` → 200;
`/subjects/biologie` → 200; `tsc` clean.

**Revert:** `git revert`.

---

## Change 6.2 — `/lesson-notes` archived — ✅ DONE

**What was there before (verified):** `/lesson-notes` (354 lines) —
per-lesson notes + questions list (pending/answered), localStorage +
Supabase `lesson_notes` via `lib/cloud-sync.ts`. **Zero inbound links** —
orphaned, not in navbar. Different data model than `/notes`
(`workspace_items`, rich editor, diagrams) — not a duplicate.

**Decision (user-approved):** archive. Owner noted the concept is worth
reviving later as a **daily learning journal** (per-lesson: what was
learned, homework, short notes) — documented in
`docs/feature-planning/01-content-and-learning.md` §2.9. The
`lesson_notes` table + sync functions still exist; revival is UI-only.

**What changed:**
- `app/lesson-notes/page.tsx` → `archive/pages/lesson-notes/page.tsx`
- Redirect `/lesson-notes(+:path*)` → `/notes`

**Verified live:** 308 → `/notes` → 200.

**Revert:** `git revert` (page + data both preserved).

---

## Change 6.3 — `/library` → `/study-sets/explore` — ✅ DONE

**What was there before (verified):** `/library` (366 lines) was NOT a
books page — it's a **public study-set marketplace** (browse `study_sets`
where `is_public`, clone button, star ratings). Orphaned (no nav, no
inbound links) and mislabeled "Bibliotheek" — the name belongs to
`/books` (the real book library: topics, collections, pinned, bookmarks,
read/study/learn modes — in nav as "Books").

**Decision (user-approved, Option A):** rename into the study-sets
namespace.

**What changed:**
- `app/library/page.tsx` → `app/study-sets/explore/page.tsx`
  (component renamed `BibliotheekPage` → `StudySetsExplorePage`)
- Redirect `/library(+:path*)` → `/study-sets/explore`
- i18n: `lib_title`/`lib_description` values updated —
  EN "Explore study sets" / "Discover and copy public study sets…",
  NL "Ontdek leersets" / "…openbare leersets…"
- `app/study-sets/page.tsx` → header gains outline "Explore study sets"
  button linking to `/study-sets/explore`

**Verified live:** `/library` → 308 → `/study-sets/explore` → 200.

**Revert:** `git revert`.

---

## Change 6.4 — `/binas` canonical — ✅ DONE

**What was there before:** `/subjects/scheikunde/binas` — thin wrapper
around subject-agnostic `BinasViewer` (chunked PDF reader). Orphaned;
the `scheikunde` slug was baked into the URL for no functional reason.

**What changed (user-approved):**
- `app/subjects/scheikunde/binas/page.tsx` → `app/binas/page.tsx`
  (`app/subjects/scheikunde/` removed — it contained only binas)
- Redirect `/subjects/scheikunde/binas(+:path*)` → `/binas`

**Verified live:** 308 → `/binas` → 200.

**Revert:** `git revert`.
