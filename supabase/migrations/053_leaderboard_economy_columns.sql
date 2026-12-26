-- Migration 053: Align leaderboard columns with the gamification v1 economy
--
-- Migration 015 created users.total_xp / current_streak / longest_streak and
-- migration 048's public_leaderboard reads them. Migration 051 introduced the
-- economy columns users.xp / streak_days which lib/gamification.ts actually
-- writes — so the leaderboard showed zeros.
--
-- This migration:
--   1. adds users.longest_streak_days (tracked by the economy code)
--   2. recreates public_leaderboard reading the economy columns with the
--      legacy 015 columns as fallback (GREATEST, so old data isn't lost)

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS longest_streak_days INTEGER NOT NULL DEFAULT 0;

DROP VIEW IF EXISTS public.public_leaderboard;
CREATE VIEW public.public_leaderboard
WITH (security_invoker = true) AS
SELECT
  u.id,
  u.username,
  u.full_name,
  u.avatar_url,
  GREATEST(COALESCE(u.xp, 0), COALESCE(u.total_xp, 0)) AS total_xp,
  GREATEST(COALESCE(u.streak_days, 0), COALESCE(u.current_streak, 0)) AS current_streak,
  GREATEST(COALESCE(u.longest_streak_days, 0), COALESCE(u.longest_streak, 0)) AS longest_streak
FROM public.users u
WHERE u.show_on_leaderboard = TRUE
  AND u.gamification_enabled = TRUE
ORDER BY total_xp DESC, current_streak DESC;

GRANT SELECT ON public.public_leaderboard TO authenticated, anon;
