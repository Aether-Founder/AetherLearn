-- ============================================================================
-- Migration 039: Reconcile tables queried by app code but missing from
-- previous migrations.
--
-- Verified against code (not live DB): every table below is referenced by
-- .from('<table>') calls in app/ or lib/. Columns were derived from the
-- actual select/insert/update payloads at those call sites.
--
-- IMPORTANT — verify against the live Supabase project before applying:
--   * If any of these tables already exist (created manually in the dashboard),
--     the IF NOT EXISTS guards make this a no-op for the CREATE, but the
--     ALTER/INDEX/POLICY statements may conflict. Check first:
--       SELECT tablename FROM pg_tables WHERE schemaname='public'
--       AND tablename IN ('groups','canvas_boards','user_profiles',
--         'study_set_progress','subject_analytics','decks','cards',
--         'lessons','leerset_pages');
--   * subject_analytics columns are a best-effort guess (code only does
--     select('*') with eq filters on user_id/subject_id and order by name).
--     Verify the real column set in the dashboard and adjust if needed.
--   * decks/cards intentionally use a SUPERSET of the three divergent
--     call-site schemas (see docs/DB_RECONCILIATION.md).
-- ============================================================================

-- ─── groups (app/groups/page.tsx) ──────────────────────────────────────────
-- Columns used: name, description, is_public, created_by, created_at
CREATE TABLE IF NOT EXISTS public.groups (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT,
  is_public BOOLEAN NOT NULL DEFAULT FALSE,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_groups_created_by ON public.groups(created_by);
CREATE INDEX IF NOT EXISTS idx_groups_public ON public.groups(is_public) WHERE is_public;

ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own and public groups" ON public.groups;
CREATE POLICY "Users can view own and public groups"
  ON public.groups FOR SELECT
  USING (auth.uid() = created_by OR is_public = TRUE);

DROP POLICY IF EXISTS "Users can insert own groups" ON public.groups;
CREATE POLICY "Users can insert own groups"
  ON public.groups FOR INSERT
  WITH CHECK (auth.uid() = created_by);

DROP POLICY IF EXISTS "Users can update own groups" ON public.groups;
CREATE POLICY "Users can update own groups"
  ON public.groups FOR UPDATE
  USING (auth.uid() = created_by)
  WITH CHECK (auth.uid() = created_by);

DROP POLICY IF EXISTS "Users can delete own groups" ON public.groups;
CREATE POLICY "Users can delete own groups"
  ON public.groups FOR DELETE
  USING (auth.uid() = created_by);

-- ─── canvas_boards (app/canvas/page.tsx) ───────────────────────────────────
-- Columns used: user_id, name, layout (jsonb {nodes, edges}), created_at, updated_at
CREATE TABLE IF NOT EXISTS public.canvas_boards (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT 'My Canvas',
  layout JSONB NOT NULL DEFAULT '{"nodes":[],"edges":[]}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_canvas_boards_user ON public.canvas_boards(user_id);

ALTER TABLE public.canvas_boards ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own canvases" ON public.canvas_boards;
CREATE POLICY "Users manage own canvases"
  ON public.canvas_boards FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ─── user_profiles (app/accessibility/page.tsx) ────────────────────────────
-- Columns used: user_id (PK, upsert onConflict), dyslexia_friendly_font,
-- high_contrast_mode, read_aloud_on_hover, text_complexity
-- NOTE: overlaps conceptually with public.users.preferences — flagged in
-- docs/DB_RECONCILIATION.md; verify which is canonical before launch.
CREATE TABLE IF NOT EXISTS public.user_profiles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  dyslexia_friendly_font BOOLEAN NOT NULL DEFAULT FALSE,
  high_contrast_mode BOOLEAN NOT NULL DEFAULT FALSE,
  read_aloud_on_hover BOOLEAN NOT NULL DEFAULT FALSE,
  text_complexity TEXT NOT NULL DEFAULT 'standard',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own profile" ON public.user_profiles;
CREATE POLICY "Users manage own profile"
  ON public.user_profiles FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ─── study_set_progress (app/api/progress/route.ts) ────────────────────────
-- Columns used: study_set_id, user_id, progress (jsonb), updated_at
-- Route uses service role + Bearer token auth, but RLS is still enabled for
-- defense in depth.
CREATE TABLE IF NOT EXISTS public.study_set_progress (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  study_set_id UUID NOT NULL REFERENCES public.study_sets(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  progress JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (study_set_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_study_set_progress_user
  ON public.study_set_progress(user_id);

ALTER TABLE public.study_set_progress ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own study set progress" ON public.study_set_progress;
CREATE POLICY "Users manage own study set progress"
  ON public.study_set_progress FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ─── subject_analytics (lib/queries/subjects.ts) ───────────────────────────
-- Code does select('*') with eq(user_id)/eq(subject_id) and order('name').
-- Column set is a best-effort superset — VERIFY against live DB / product
-- requirements before relying on analytics values.
CREATE TABLE IF NOT EXISTS public.subject_analytics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject_id UUID REFERENCES public.subjects(id) ON DELETE CASCADE,
  name TEXT,
  metrics JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_subject_analytics_user
  ON public.subject_analytics(user_id);
CREATE INDEX IF NOT EXISTS idx_subject_analytics_subject
  ON public.subject_analytics(subject_id);

ALTER TABLE public.subject_analytics ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own subject analytics" ON public.subject_analytics;
CREATE POLICY "Users manage own subject analytics"
  ON public.subject_analytics FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ─── decks + cards (admin/artisan deliver, lib/learning-sets legacy sync) ──
-- Three divergent call sites exist (see docs/DB_RECONCILIATION.md):
--   * app/admin/artisan/page.tsx : decks(user_id,name,description),
--     cards(deck_id,front,back,source_text)
--   * lib/learning-sets.ts      : decks(name,description,created_at),
--     cards(deck_id,question,answer)
--   * artisan-daemon/deliverer.ts writes study_sets/flashcards instead
-- This creates a SUPERSET so all current writers keep working; consolidating
-- onto study_sets/flashcards is tracked as follow-up work.
CREATE TABLE IF NOT EXISTS public.decks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_decks_user ON public.decks(user_id);

ALTER TABLE public.decks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own decks" ON public.decks;
CREATE POLICY "Users manage own decks"
  ON public.decks FOR ALL
  USING (user_id IS NULL OR auth.uid() = user_id)
  WITH CHECK (user_id IS NULL OR auth.uid() = user_id);

CREATE TABLE IF NOT EXISTS public.cards (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  deck_id UUID NOT NULL REFERENCES public.decks(id) ON DELETE CASCADE,
  -- Union of fields used by the different writers:
  question TEXT,
  answer TEXT,
  front TEXT,
  back TEXT,
  source_text TEXT,
  number TEXT,
  order_index INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cards_deck ON public.cards(deck_id);

ALTER TABLE public.cards ENABLE ROW LEVEL SECURITY;

-- Access mirrors the parent deck's ownership.
DROP POLICY IF EXISTS "Users manage cards in own decks" ON public.cards;
CREATE POLICY "Users manage cards in own decks"
  ON public.cards FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.decks d
      WHERE d.id = cards.deck_id
        AND (d.user_id IS NULL OR d.user_id = auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.decks d
      WHERE d.id = cards.deck_id
        AND (d.user_id IS NULL OR d.user_id = auth.uid())
    )
  );

-- ─── lessons (app/admin/lessons, app/api/admin/lessons) ────────────────────
-- Admin-curated global content. Columns used: title, description, subject,
-- chapter, content (jsonb).
-- WRITES: no user policies → only the service role can write (same pattern
-- as admin_settings in migration 037). The admin pages currently use the
-- browser client, so writes will be denied until they are rewired to
-- service-role API routes — flagged in docs/DB_RECONCILIATION.md.
CREATE TABLE IF NOT EXISTS public.lessons (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  description TEXT,
  subject TEXT,
  chapter TEXT,
  content JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can read lessons" ON public.lessons;
CREATE POLICY "Authenticated users can read lessons"
  ON public.lessons FOR SELECT
  TO authenticated
  USING (true);
-- Intentionally no INSERT/UPDATE/DELETE policies: service-role only.

-- ─── leerset_pages (app/admin/leerset-pages) ───────────────────────────────
-- Admin-curated pages. Columns used: title, description, content (jsonb),
-- button_config (jsonb), created_at, updated_at. Same write restriction as
-- lessons — see note above.
CREATE TABLE IF NOT EXISTS public.leerset_pages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  description TEXT,
  content JSONB NOT NULL DEFAULT '{}'::jsonb,
  button_config JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.leerset_pages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can read leerset pages" ON public.leerset_pages;
CREATE POLICY "Authenticated users can read leerset pages"
  ON public.leerset_pages FOR SELECT
  TO authenticated
  USING (true);
-- Intentionally no INSERT/UPDATE/DELETE policies: service-role only.
