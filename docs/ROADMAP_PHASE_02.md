# Roadmap Phase 02 — Core learning workflows

Status: ✅ DONE (2026-12-18) — branch `main`

Scope decisions (owner):
- Focused mode = the existing `gamification_enabled` profile toggle, wired up.
- No AI features anywhere except Artisan — everything else stays manual.
- Pricing: completely free for now — no billing code.

## 2.1 Focused mode (gamification off-switch)

- New hook `hooks/useGamificationEnabled.ts` — reads
  `users.gamification_enabled`, cached in `localStorage`
  (`aether_gamification_enabled`) to avoid flicker.
- Streak UI now hidden unless the toggle is ON:
  - `components/dashboard/DashboardOverview.tsx` — streak stat card +
    streak summary row
  - `app/today/page.tsx` — streak stat card
  - `app/statistics/page.tsx` — streak panel
- The Settings toggle (`app/settings/page.tsx`) already read/wrote the
  column — it just never affected anything until now.
- Note: `hooks/useGamification.ts` remains a stub (no XP/streak backend);
  the study page streak was already gated behind `state.enabled` (always
  false). Orphaned gamification components (`GamificationPanel`,
  `Achievements`, `AchievementShowcase`, `HomeworkStreaks`, etc.) are
  unused and untouched.

## 2.2 Exam fields: time + location

- `Test` gains `time?: string` + `location?: string` — stored inside the
  existing `test_items.data.test` JSONB, **no migration needed**.
- Create/edit form (`app/exam/page.tsx`) — time picker + location input.
- Displayed on the exam list card and `/exam/[id]` detail page.
- i18n keys added (en/nl).

## 2.3 Study-plan regeneration (manual, no AI)

- `buildStudyPlan` extracted to `lib/study-plan.ts` (deterministic:
  days-until → daily minutes → priority subjects).
- `/exam/[id]` detail page: "Regenerate" button on the plan card rebuilds
  the plan from today (resets `completedDays`); tests with no plan get a
  "Generate plan" card. Persists to localStorage + `test_items`.
- Note: `completedDays` was never incremented anywhere — still a manual/
  future concern, not part of this phase.

## 2.4 Share links for public study sets

- New public route `app/study-sets/shared/[id]/page.tsx`:
  - Works for guests (all pages are already public per middleware).
  - Shows title, description, subject, creator, card count, first 3
    flashcards read-only; remaining cards shown as a locked count.
  - Guests → "Log in to study" / "Create free account" (with redirect
    back to the shared page).
  - Logged-in non-owner → "Clone to my account" via `clone_study_set` RPC.
  - Owner → "Open study set".
- Share button on `/study-sets/[id]` copies
  `{origin}/study-sets/shared/{id}` — only rendered when
  `is_public = true` (`isPublic` now mapped in `lib/learning-sets.ts`).

## Bug fixes found along the way

- **`clone_study_set` RPC was broken** — written for the legacy
  decks/cards schema (`front`/`back`/`position`), missing `slug` +
  `UNIQUE(user_id, slug)` handling. Rewritten in
  `supabase/migrations/047_fix_clone_study_set.sql` for the real
  `study_sets`/`flashcards` schema (question/answer/number/order_index,
  copies slug/content_json/source_* metadata, bumps `clone_count`).
- **Wrong RPC arg names in callers** — explore page and the new share
  page used `source_deck_id`/`target_user_id`; the function takes
  `original_deck_id`/`new_user_id`. `types/database.types.ts` updated to
  match (args + `Returns: string`).

## Manual step required

Run `supabase/migrations/047_fix_clone_study_set.sql` in the Supabase SQL
Editor, then `046_official_content_flag.sql` if not already applied.
