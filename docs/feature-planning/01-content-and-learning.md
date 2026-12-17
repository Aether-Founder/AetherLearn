# 01 — Content & Learning: Book Summaries, Flashcards, Who Adds Content

**Scope:** the learning-content side of AetherLearn — book summaries,
flashcard sets, AI-generated content, and the roles of students vs. the
admin (owner) in creating content. English-first app.

**Product direction (from strategy discussion):** an open learning
platform in the spirit of Quizlet/StudyGo — students can study anything
and create their own sets — PLUS official book-summary/flashcard packages
created by the owner as a quality-marked, premium layer. Freemium model
under consideration (free tier + paid "Pro"). Target users include
working professionals and part-time students → the app must look
professional and calm, not childish (no forced gamification).

---

## 1. Content model — what exists today

| Capability | Status | Where |
|---|---|---|
| Study sets (flashcard collections) | ✅ | `/study-sets`, tables `study_sets`/`flashcards` (unified in Phase 2.6) |
| Study modes per set (flashcards / MCQ / write / test) | ✅ | `/study/[id]/[mode]` |
| Student-created sets (manual) | ✅ | `/study-sets/create`, `CreateLearningSetForm` |
| Set sharing / cloning | 🟡 | `is_public` flag + `clone_study_set` RPC + `/library` browse-clone — no share links |
| Book library with topics/collections/pins/bookmarks | ✅ | `/books`, `/library` |
| Book *summaries* as structured content | 🟡 | books exist as reading content; no per-chapter summary+flashcard package format yet |
| Official/admin-authored content | 🟡 | admin can manage lessons/leerset-pages/sources; no "official book package" type distinct from user sets |
| AI text/PDF → flashcard set | 🟡 | `/api/llm/[page]` + `/[page]/ai` (admin-gated) + Artisan queue (`artisan_queue` table, `/artisan`, `/admin/artisan`) — pipeline exists but is manual/admin-driven |
| Deep async "Artisan" processing (upload → wait → structured package) | 🟡 | queue + admin delivery exist; no automated AI worker, no student-facing "submit and wait" premium flow |
| Anki (.apkg) / Quizlet import | ❌ | nothing found |
| Audio summaries (TTS) | ❌ | nothing found |
| Course hubs (university + course-code grouping) | ❌ | subjects exist but no course-code/university taxonomy |
| Folders/subfolders + color coding per subject | 🟡 | subjects have colors; no user folder trees for sets |
| Themes: dark/light | ✅ | `next-themes` in `/settings` |
| Sepia/focus theme, custom backgrounds | ❌ | not present |
| Gamification (XP, streaks) | 🟡 | streaks exist (`fetchCloudStreak`); **no way to disable gamification** — needed for the professional/focused profile |
| Study groups | 🟡 | `/groups` page exists — depth unverified (no live presence/leaderboards confirmed) |
| Subscriptions / payments / free-vs-pro tiers | ❌ | no Stripe/Paddle/billing code anywhere |
| Calendar sync (.ics export) | ❌ | `/api/calendar` exists (GET/POST) but no .ics/Google export found |

---

## 2. Feature requirements from the discussion

### 2.1 Book summaries + flashcard packages (the core premium content)

- Per-book, per-chapter **structured summaries** (not raw book text).
- Matching **FSRS flashcard sets** per chapter.
- Explanations of hard concepts (analogies + examples).
- Practice exercises with step-by-step solutions.
- A mock exam at exam level (MCQ + open questions).
- **Copyright-safe generation workflow:** use existing public flashcard
  sets / chapter structures as *inspiration*; AI rewrites all definitions,
  questions and explanations so content is original but still maps to the
  real book.
- Content pipeline suggestion: standardized AI prompt structure —
  table of contents + key concepts per chapter → structured summary →
  30–50 flashcards. Start with ~50 worldwide-standard textbooks
  (e.g. Campbell Biology, Krugman Economics) that work in NL, UK and US.

### 2.2 Content authorship — students AND admin

- **Students:** create sets manually (exists), generate sets from
  their own notes/PDF/text via AI (partially exists via Artisan/LLM),
  share sets publicly (exists via `is_public` + clone; share *links* missing).
- **Admin (owner):** publish official book packages — needs a distinct
  "official" content type/flag so official summaries are visibly
  quality-marked and (later) premium-gated. Current admin tooling manages
  lessons/leerset-pages/sources but not a book-package entity.
- Community contribution path suggested in discussion: verified student
  uploads rewarded (free Pro / payment) — future feature, not built.

### 2.3 English-first

- App UI: English is the primary language; Dutch remains a locale option.
  (Routing cleanup is already moving all route names to English.)
- Content: official book packages should target English-language
  textbooks first (usable in NL international studies + UK/US), with
  Dutch content as a second wave.

### 2.4 Exam command center ("helicopter view")

Discussed heavily — **largely exists already** after Phase 3:

- ✅ Exam hub `/exam` + per-exam `/exam/[id]` + subject content tree
  `/exam/subjects/[subjectId]/[chapterId]/[paragraphId]`
- ✅ Countdown to test dates, per-subject test dates
- 🟡 "One ordered overview page per exam" — the subject tree exists but
  isn't yet a single unified "everything for this exam" view with
  books+sets+resources+practice sections
- ✅ Study planner generating plans (`/exam`, `/exam/study-plan`)
- ✅ Agenda integration (`/agenda` cloud-synced)
- ❌ Per-exam exact *time* (not just date), location/room field
- ❌ AI availability-aware replanning ("I can study Mon–Fri 14:00–18:00")
- ❌ Clickable agenda blocks that launch a study session directly
- ❌ "Replan missed sessions" button

### 2.5 Artisan deep-processing (premium async AI)

- Student uploads large raw material (book PDF, slides, photos, links),
  chooses "deep dive", waits hours–days, receives: structured chapter
  summaries, quality flashcard sets, concept explanations, exercises
  with worked solutions, and a full mock exam.
- **Current state:** `artisan_queue` table + `/artisan` upload UI +
  `/admin/artisan` manual delivery exists — the *queue and delivery*
  mechanics are built; the **automated AI pipeline is not** (currently
  admin-manual). This is the biggest single feature gap and the proposed
  premium differentiator.

### 2.6 Study groups & customization

- Shared folders per course/friend group — `/groups` exists, depth TBD.
- Live "studying now" presence, group leaderboards (consistency-based) — ❌
- Custom folders/subfolders, per-subject color codes — 🟡 (subject colors
  exist; user folder trees don't)
- Themes: dark/light ✅; sepia/focus theme ❌; custom backgrounds ❌

### 2.7 Professional/focused mode (vs gamified)

- Onboarding choice: "Focused/Professional" (no XP, no streaks, no
  sounds) vs "Active/Gamified" — **entirely missing**; streaks currently
  always on. Settings need a gamification off-switch at minimum.

### 2.8 Growth/monetization features (from discussion)

- Freemium tiers (free: manual sets + limited AI; pro: unlimited AI,
  official books, stats) — ❌ no billing at all yet.
- Anki/Quizlet import — ❌ (high-value, low-cost to add later).
- Shareable set links (viral loop) — 🟡 (public+clone exists; direct
  share URL doesn't).
- Programmatic SEO: public summary/set pages indexable by Google — 🟡
  `/library` + public study sets partially cover this.
- YouTube book-explainer channel — marketing, not app code.

### 2.9 Daily learning journal (revival idea — archived `/lesson-notes`)

- **Idea (owner, 2026-12):** a lightweight per-lesson journal — each day,
  the student writes a few short notes per lesson: what was learned,
  what the homework was, quick reflections. Pairs naturally with the
  `/today` daily briefing and `/exam` planning.
- **Prior art in codebase:** `/lesson-notes` was archived in routing
  Phase 6.2 (orphaned page, moved to `archive/pages/lesson-notes/`).
  It already had the right shape: per-lesson notes + a questions list
  (pending/answered), localStorage cache + Supabase `lesson_notes`
  table via `lib/cloud-sync.ts` (`fetchLessonNotes`, `upsertLessonNote`,
  `deleteLessonNote`). The `lesson_notes` table and sync functions still
  exist — revival is UI work, not a data rebuild.
- **Why it could be useful:** closes the learn → reflect → plan loop;
  feeds `/today` ("yesterday you noted X") and spaced-repetition error
  review. Cheap to rebuild better than the archived version was.
- **Status:** ❌ not built — candidate for a future phase.

---

## 3. Gap summary — what to build, in suggested order

| # | Feature | Effort | Why first |
|---|---|---|---|
| 1 | "Official content" flag/type for admin-published book packages | S | Foundation for premium content; small schema + UI change |
| 2 | Gamification off-switch / focused mode | S | Core promise to working professionals; cheap to add |
| 3 | Share links for public study sets | S | Viral loop; tables already support `is_public` |
| 4 | Per-exam time + location fields, unified exam helicopter view | M | Completes the `/exam` command center already built |
| 5 | AI availability-aware study planner + agenda action blocks | M | Uses existing agenda + planner data |
| 6 | Automated Artisan pipeline (LLM worker behind `artisan_queue`) | L | The premium differentiator; queue infra already exists |
| 7 | Book-package content format (chapter summaries + card sets + exercises + mock exam) | L | The actual premium product; needs #1 first |
| 8 | Anki/Quizlet import | M | Growth feature; independent |
| 9 | Billing/subscriptions (free vs pro gates) | L | Needed before charging; after content exists |
| 10 | Study groups depth (presence, leaderboards, course hubs) | L | Retention layer; after core loops proven |

## 4. Open questions for the owner

- ~~Which study direction / first 3–5 books for the launch niche?~~
  **Answered (2026-12-18):** launch titles are *Shoe Dog* (Phil Knight),
  *Atomic Habits* (James Clear), and the *Steve Jobs* biography
  (Walter Isaacson). Global audience, English-first.
- Pricing: monthly vs. yearly push (yearly recommended in discussion)?
- Does "official content" live in `study_sets` with a flag, or a new
  `book_packages` table?
- ~~Artisan pipeline: which LLM provider(s), and is human review required
  before delivery?~~ **Answered (2026-12-18):** the Artisan worker runs
  on the owner's laptop via a Supabase queue; the owner reviews and
  publishes results **manually** — no automated review gate needed in
  the app. LLM provider choice is irrelevant (owner supplies it).
