-- ============================================================================
-- Migration: Official content flag (Phase 03 — book packages)
-- ============================================================================
-- Marks admin-published/curated content (official book packages: summaries,
-- study sets, quizzes) so the app can distinguish it from community content.
-- Pricing/monetization is deferred — this is only a content-quality flag.
-- ============================================================================

ALTER TABLE public.study_sets
  ADD COLUMN IF NOT EXISTS is_official BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE public.books
  ADD COLUMN IF NOT EXISTS is_official BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_study_sets_official
  ON public.study_sets(is_official) WHERE is_official;

CREATE INDEX IF NOT EXISTS idx_books_official
  ON public.books(is_official) WHERE is_official;

COMMENT ON COLUMN public.study_sets.is_official IS
  'Admin-published official content (e.g. book package study sets)';
COMMENT ON COLUMN public.books.is_official IS
  'Admin-published official book in the catalog';
