# Phase 6 — Content & Learning Paths

**Status:** planned — steps 6.2–6.4 need product decisions.
**Checkpoint after:** `checkpoint/post-phase-6`

---

## Change 6.1 — Unify `/learn/[subjectId]/[pageId]` and `/[page]`

**What was there before:** two routes render the same lesson content:
- `/[page]` — dynamic content page (the `[page]` segment resolves content
  JSON via `lib/content-page.ts`); also has `/ai`, `/copy`, `/raw` children
- `/learn/[subjectId]/[pageId]` — thin async wrapper returning
  `<JsonLessonPage params={{ page: pageId }} />` — same renderer, different URL

**What changed:** pick canonical lesson URL (recommend `/learn/[subjectId]/[pageId]`
— it's RESTful and subject-scoped), redirect `/[page]` -> `/learn/...` where
a subject mapping exists, keep `/[page]` only for unmapped/global pages.
Exact mapping logic decided during implementation.

**Why:** same content reachable at two URL shapes hurts SEO and confuses
link-sharing.

**Revert:** `git revert`.

---

## Change 6.2 — `/lesson-notes` rename/merge (DECISION NEEDED)

**What was there before:** `/lesson-notes` — per-lesson notes cloud-synced
to `lesson_notes` table; `/notes` — full workspace (`workspace_items`
table, rich editor, 1000+ lines). Two note surfaces.

**What changed (DECISION NEEDED):** either rename `/lesson-notes` ->
`/my-notes` for clarity, or merge it into `/notes` as a filtered view and
redirect. Data model differs (`lesson_notes` vs `workspace_items`) so a
true merge needs a data decision too.

---

## Change 6.3 — `/library` vs `/books` (DECISION NEEDED)

**What was there before:** `/library` (366 lines) — content library with
clone functionality; `/books` + `[slug]` read/study/learn — book reading
feature with engagement sync.

**What changed (DECISION NEEDED):** verify whether library = "all content
browsable" and books = "long-form reading" (distinct, keep both, clarify
nav labels) or true overlap (merge).

---

## Change 6.4 — `/subjects/scheikunde/binas` alias (optional)

**What was there before:** hardcoded subject-scoped path for the Binas PDF
viewer — works, but the slug `scheikunde` is baked into the URL.

**What changed (optional):** add `/binas` alias route if more subjects will
get PDF viewers later; otherwise leave as-is — it's a legitimate
subject-scoped feature page.
