-- ============================================================================
-- Migration 050: user signup trigger + backfill
--
-- public.handle_new_user() and the on_auth_user_created trigger existed in
-- 001_initial_schema.sql but were missing from the catch-up/consolidated
-- scripts, so on databases built from those scripts new signups never got a
-- public.users row (registration relies on this trigger; the users table has
-- no INSERT RLS policy for client-side creation).
--
-- This migration:
--   1. (Re)creates the trigger function and trigger.
--   2. Backfills public.users for any auth.users row that lacks a profile.
-- ============================================================================

-- 1. Function to create user profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, username, full_name, created_at)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'username', SPLIT_PART(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    NOW()
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Trigger on auth.users (drop first so re-runs are clean)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 3. Backfill: create profile rows for auth users that don't have one.
--    Usernames must be unique; if the natural username is taken, suffix the
--    first 8 chars of the user id.
INSERT INTO public.users (id, username, full_name, created_at)
SELECT u.id, cand.username, cand.full_name, NOW()
FROM auth.users u
CROSS JOIN LATERAL (
  SELECT
    CASE
      WHEN EXISTS (SELECT 1 FROM public.users p WHERE p.username = v_base)
      THEN v_base || '-' || substr(u.id::text, 1, 8)
      ELSE v_base
    END AS username,
    COALESCE(u.raw_user_meta_data->>'full_name', u.email) AS full_name
  FROM (SELECT COALESCE(u.raw_user_meta_data->>'username', split_part(u.email, '@', 1)) AS v_base) b
) cand
WHERE NOT EXISTS (SELECT 1 FROM public.users p WHERE p.id = u.id)
ON CONFLICT DO NOTHING;
