# Study Sets + FSRS — Supabase Setup & Test Checklist

> **Reminder:** run the manual Supabase steps below, then work through the
> checklist before considering this feature done. Code shipped in commit
> `5cc873f` (migration `052_study_set_visibility_progress.sql`).

## Manual steps (Supabase Dashboard)

1. Open **SQL Editor** → run `supabase/migrations/052_study_set_visibility_progress.sql`
   (or apply `051_gamification.sql` first if the gamification economy columns
   aren't in the DB yet — everything since Phase 4 no-ops without it).
2. **Table Editor** → verify RLS policies exist on `study_sets`, `flashcards`,
   and `study_set_progress` matching migration 052:
   - `study_sets`: SELECT = owner OR `is_public`; INSERT/UPDATE/DELETE = owner only
   - `flashcards`: visibility inherited from parent `study_sets` row
   - `study_set_progress`: all ops restricted to `auth.uid() = user_id`
3. Optional sanity check: `study_sets.is_public` column default should be `false`.

## Test checklist

### Private vs public visibility

- [ ] Create a study set with the visibility toggle **OFF** → confirm
      `is_public = false` in Table Editor; open `/study-sets/[id]` in an
      incognito window → set should NOT be visible.
- [ ] Toggle **ON** → incognito can open `/study-sets/[id]`, the set appears in
      `/study-sets/explore` and `/search`; the share button copies the working
      `/study-sets/[id]` link.
- [ ] Logged out (guest) → `/study-sets/explore` shows public sets; private
      sets are invisible everywhere, including via direct URL.
- [ ] "My sets" page (`/study-sets`) shows only your own + local sets — not
      other users' public sets.

### Per-user FSRS progress

- [ ] As user B, open user A's **public** study set and practice a card →
      `study_set_progress` table has **two separate rows** (one per
      `user_id`), neither overwriting the other.
- [ ] Rate cards (Again/Hard/Good/Easy) → row's `progress` JSONB updates
      within ~2s (debounced sync); `updated_at` changes.
- [ ] Clear localStorage or switch browser/device → FSRS due dates, stability,
      difficulty, reps, and card states are identical (hydrated from
      Supabase on set open).
- [ ] Reset progress on a set → remote `progress` row is overwritten with the
      empty/reset map (not left stale).

### Regression

- [ ] Create/edit/delete study sets still works online; offline save path
      still writes to local storage and syncs later.
- [ ] `/study-sets/shared/[id]` preview page still works for public sets.
- [ ] `npx tsc --noEmit` clean (verified at commit time).
