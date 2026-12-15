-- ============================================================================
-- Migration 043: test_items (replaces aether_tests + aether_study_plans)
--
-- /test-planning stores upcoming tests (subject, date, type, required grade,
-- completion) plus a generated 1:1 study plan. The plan is embedded in data
-- because it is never edited independently of its test.
-- Follows the homework_items pattern: TEXT id (client-generated
-- 'test_<timestamp>' ids sync as-is), full payload in data JSONB.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.test_items (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  test_date DATE,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_test_items_user ON public.test_items(user_id);
CREATE INDEX IF NOT EXISTS idx_test_items_date ON public.test_items(test_date);

ALTER TABLE public.test_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own test items" ON public.test_items;
CREATE POLICY "Users manage own test items"
  ON public.test_items FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
