-- ============================================================================
-- Migration 044: error_entries (replaces aether_foutenlogboek localStorage)
--
-- /error-log is a user-curated mistake journal (question, answers, cause,
-- rule, review status). Distinct from error_log, which is auto-written quiz
-- telemetry. TEXT id — 'fout_<ts>' fallback ids sync as-is.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.error_entries (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT,
  status TEXT,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_error_entries_user ON public.error_entries(user_id);
CREATE INDEX IF NOT EXISTS idx_error_entries_status ON public.error_entries(status);

ALTER TABLE public.error_entries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own error entries" ON public.error_entries;
CREATE POLICY "Users manage own error entries"
  ON public.error_entries FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
