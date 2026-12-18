-- 048: Group membership + leaderboards
-- Adds real membership to groups, a member_count column, an opt-in public
-- streak flag on users, and safe leaderboard read paths.

-- ============================================================================
-- group_members
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.group_members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  group_id UUID NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'member')),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (group_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_group_members_group ON public.group_members(group_id);
CREATE INDEX IF NOT EXISTS idx_group_members_user ON public.group_members(user_id);

ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY;

-- Members can see membership of groups they belong to, plus public groups.
DROP POLICY IF EXISTS "View group members" ON public.group_members;
CREATE POLICY "View group members" ON public.group_members
  FOR SELECT USING (
    auth.uid() = user_id
    OR EXISTS (
      SELECT 1 FROM public.groups g
      WHERE g.id = group_members.group_id
        AND (g.is_public = TRUE OR g.created_by = auth.uid()
             OR EXISTS (SELECT 1 FROM public.group_members m
                        WHERE m.group_id = g.id AND m.user_id = auth.uid()))
    )
  );

-- Users can join groups (membership row for themselves only).
DROP POLICY IF EXISTS "Join groups" ON public.group_members;
CREATE POLICY "Join groups" ON public.group_members
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Users can leave groups; owners can remove any member of their own group.
DROP POLICY IF EXISTS "Leave or manage groups" ON public.group_members;
CREATE POLICY "Leave or manage groups" ON public.group_members
  FOR DELETE USING (
    auth.uid() = user_id
    OR EXISTS (
      SELECT 1 FROM public.groups g
      WHERE g.id = group_members.group_id AND g.created_by = auth.uid()
    )
  );

-- Auto-add creator as owner when a group is created.
CREATE OR REPLACE FUNCTION public.add_group_owner()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.group_members (group_id, user_id, role)
  VALUES (NEW.id, NEW.created_by, 'owner')
  ON CONFLICT (group_id, user_id) DO NOTHING;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_add_group_owner ON public.groups;
CREATE TRIGGER trg_add_group_owner
  AFTER INSERT ON public.groups
  FOR EACH ROW EXECUTE FUNCTION public.add_group_owner();

-- Backfill owners for existing groups.
INSERT INTO public.group_members (group_id, user_id, role)
SELECT id, created_by, 'owner' FROM public.groups
ON CONFLICT (group_id, user_id) DO NOTHING;

-- Denormalized member count kept in sync by trigger.
ALTER TABLE public.groups ADD COLUMN IF NOT EXISTS member_count INTEGER NOT NULL DEFAULT 0;

CREATE OR REPLACE FUNCTION public.sync_group_member_count()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.groups SET member_count = member_count + 1 WHERE id = NEW.group_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.groups SET member_count = GREATEST(member_count - 1, 0) WHERE id = OLD.group_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END $$;

DROP TRIGGER IF EXISTS trg_group_member_count ON public.group_members;
CREATE TRIGGER trg_group_member_count
  AFTER INSERT OR DELETE ON public.group_members
  FOR EACH ROW EXECUTE FUNCTION public.sync_group_member_count();

UPDATE public.groups g SET member_count = (
  SELECT COUNT(*) FROM public.group_members m WHERE m.group_id = g.id
);

-- ============================================================================
-- Leaderboard opt-in
-- ============================================================================
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS show_on_leaderboard BOOLEAN NOT NULL DEFAULT FALSE;

COMMENT ON COLUMN public.users.show_on_leaderboard IS
  'Opt-in: expose username/name/avatar/streaks on public leaderboards.';

-- Safe public leaderboard view: only opted-in users, explicit columns only.
-- security_invoker=off (default definer) so it can read across RLS; the WHERE
-- clause is the privacy gate.
DROP VIEW IF EXISTS public.public_leaderboard;
CREATE VIEW public.public_leaderboard
WITH (security_barrier = true) AS
SELECT
  u.id,
  u.username,
  u.full_name,
  u.avatar_url,
  u.current_streak,
  u.longest_streak,
  u.total_xp,
  u.last_study_date
FROM public.users u
WHERE u.show_on_leaderboard = TRUE
  AND u.gamification_enabled = TRUE;

GRANT SELECT ON public.public_leaderboard TO authenticated, anon;

-- Per-group leaderboard: streaks of opted-in members of one group.
CREATE OR REPLACE FUNCTION public.group_leaderboard(p_group_id UUID)
RETURNS TABLE (
  user_id UUID,
  username TEXT,
  full_name TEXT,
  avatar_url TEXT,
  current_streak INTEGER,
  longest_streak INTEGER,
  total_xp INTEGER,
  role TEXT
)
LANGUAGE sql SECURITY DEFINER SET search_path = public STABLE AS $$
  SELECT u.id, u.username, u.full_name, u.avatar_url,
         u.current_streak, u.longest_streak, u.total_xp, m.role
  FROM public.group_members m
  JOIN public.users u ON u.id = m.user_id
  WHERE m.group_id = p_group_id
    AND u.show_on_leaderboard = TRUE
    AND u.gamification_enabled = TRUE
    -- caller must be able to see the group (member, owner, or public group)
    AND (
      EXISTS (SELECT 1 FROM public.group_members cm
              WHERE cm.group_id = p_group_id AND cm.user_id = auth.uid())
      OR EXISTS (SELECT 1 FROM public.groups g
                 WHERE g.id = p_group_id AND (g.is_public = TRUE OR g.created_by = auth.uid()))
    )
  ORDER BY u.current_streak DESC, u.total_xp DESC;
$$;

GRANT EXECUTE ON FUNCTION public.group_leaderboard(UUID) TO authenticated;

-- Member directory: usernames/avatars of members of a group the caller can see.
-- Needed because public.users RLS only exposes your own row.
CREATE OR REPLACE FUNCTION public.group_member_directory(p_group_id UUID)
RETURNS TABLE (
  user_id UUID,
  username TEXT,
  full_name TEXT,
  avatar_url TEXT,
  role TEXT,
  joined_at TIMESTAMPTZ
)
LANGUAGE sql SECURITY DEFINER SET search_path = public STABLE AS $$
  SELECT u.id, u.username, u.full_name, u.avatar_url, m.role, m.joined_at
  FROM public.group_members m
  JOIN public.users u ON u.id = m.user_id
  WHERE m.group_id = p_group_id
    AND (
      EXISTS (SELECT 1 FROM public.group_members cm
              WHERE cm.group_id = p_group_id AND cm.user_id = auth.uid())
      OR EXISTS (SELECT 1 FROM public.groups g
                 WHERE g.id = p_group_id AND (g.is_public = TRUE OR g.created_by = auth.uid()))
    )
  ORDER BY m.joined_at ASC;
$$;

GRANT EXECUTE ON FUNCTION public.group_member_directory(UUID) TO authenticated;
