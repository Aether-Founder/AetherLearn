-- Gamification v1 economy columns on public.users
-- See docs/UNIVERSAL_APP_PLAN.md (Phase 4)
-- Idempotent: safe to run multiple times.

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS hearts integer NOT NULL DEFAULT 5,
  ADD COLUMN IF NOT EXISTS energy integer NOT NULL DEFAULT 100,
  ADD COLUMN IF NOT EXISTS last_energy_updated_at timestamptz,
  ADD COLUMN IF NOT EXISTS study_coins integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS xp integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS streak_days integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_study_date date;

-- Backfill timestamps so lazy energy regen has a baseline
UPDATE public.users
SET last_energy_updated_at = now()
WHERE last_energy_updated_at IS NULL;
