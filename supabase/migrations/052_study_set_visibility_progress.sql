-- Migration 052: Study-set visibility + per-user FSRS progress hardening
--
-- study_sets / flashcards RLS already exists (001/005) and is correct:
--   SELECT  → owner OR is_public
--   INSERT/UPDATE/DELETE → owner only
-- study_set_progress exists (039) with UNIQUE(study_set_id, user_id)
-- and owner-only RLS; its `progress` JSONB stores the whole per-term
-- progressMap including fsrsCard snapshots.
--
-- This migration is idempotent and only adds what's missing:
--   1. index on study_set_progress.study_set_id (lookups by set)
--   2. reaffirm RLS policies (drop + recreate) so a fresh DB matches prod
--   3. explicit is_public DEFAULT FALSE guard

-- ─── 1. Index for per-set progress lookups ──────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_study_set_progress_set
  ON public.study_set_progress(study_set_id);

-- ─── 2. Reaffirm study_sets RLS (idempotent) ────────────────────────────────
ALTER TABLE public.study_sets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own and public sets" ON public.study_sets;
CREATE POLICY "Users can view own and public sets"
  ON public.study_sets FOR SELECT
  USING (auth.uid() = user_id OR is_public = TRUE);

DROP POLICY IF EXISTS "Users can insert own sets" ON public.study_sets;
CREATE POLICY "Users can insert own sets"
  ON public.study_sets FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own sets" ON public.study_sets;
CREATE POLICY "Users can update own sets"
  ON public.study_sets FOR UPDATE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own sets" ON public.study_sets;
CREATE POLICY "Users can delete own sets"
  ON public.study_sets FOR DELETE
  USING (auth.uid() = user_id);

-- ─── 3. Reaffirm flashcards RLS (inherit visibility from parent set) ────────
ALTER TABLE public.flashcards ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view flashcards from accessible sets" ON public.flashcards;
CREATE POLICY "Users can view flashcards from accessible sets"
  ON public.flashcards FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.study_sets
      WHERE study_sets.id = flashcards.study_set_id
        AND (study_sets.user_id = auth.uid() OR study_sets.is_public = TRUE)
    )
  );

DROP POLICY IF EXISTS "Users can manage flashcards in own sets" ON public.flashcards;
CREATE POLICY "Users can manage flashcards in own sets"
  ON public.flashcards FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.study_sets
      WHERE study_sets.id = flashcards.study_set_id
        AND study_sets.user_id = auth.uid()
    )
  );

-- ─── 4. Reaffirm study_set_progress RLS (per-user rows only) ────────────────
ALTER TABLE public.study_set_progress ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own study set progress" ON public.study_set_progress;
CREATE POLICY "Users manage own study set progress"
  ON public.study_set_progress FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ─── 5. is_public must default to private ───────────────────────────────────
ALTER TABLE public.study_sets
  ALTER COLUMN is_public SET DEFAULT FALSE;
