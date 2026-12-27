-- ============================================================================
-- FULL_SCHEMA_ALL.sql
-- Single idempotent script containing EVERY migration (001-050) plus the
-- catch-up reconciliations. Safe to run on any database state: each
-- statement is wrapped in an exception guard, so objects that already
-- exist are skipped and failures are collected in _catchup_errors.
--
-- Apply in Supabase Dashboard -> SQL Editor -> paste whole file -> Run.
-- Afterwards check:
--   SELECT step, snippet, err FROM _catchup_errors
--   WHERE err NOT ILIKE '%already exists%' ORDER BY step;
-- (0 rows = everything applied cleanly)
-- ============================================================================

CREATE TEMP TABLE IF NOT EXISTS _catchup_errors (
  step INT,
  snippet TEXT,
  err TEXT
);
TRUNCATE _catchup_errors;

-- ============================================================================
-- AetherLearn — CATCH-UP MIGRATION (manual apply, SQL Editor)
-- Generated 2026-12-18 from supabase/migrations/*.sql
--
-- PURPOSE: the live project (zbppznuwwcjdbdbkexyq) only ever received a subset
-- of migrations. Verified missing via PostgREST audit: 35+ tables including
-- decks, cards, inbox, tasks, workspace_items, agenda_events, test_items,
-- error_entries, user_profiles, books, grades, groups, lessons, ai_usage,
-- embeddings, deck_ratings, user_settings, user_templates and more — plus
-- missing COLUMNS on existing tables (study_sets clone/rating cols, users
-- i18n/gamification cols).
--
-- WHAT THIS SCRIPT DOES:
--   * Replays every migration that creates missing objects, in numeric order
--   * All CREATE TABLE -> IF NOT EXISTS; CREATE POLICY/TRIGGER/INDEX get
--     DROP IF EXISTS guards; CREATE VIEW -> OR REPLACE; column adds already
--     use IF NOT EXISTS in the sources
--   * 027 is included as an EXTRACT (achievement_definitions + error_logs
--     only) — its seed data touches existing tables and is intentionally skipped
--   * Skipped on purpose: 001 (core tables exist), 006 (dead notion engine),
--     018 (learning tables already exist), 020/021 (superseded by 022/038),
--     024 (subject_analytics already exists as a working relation),
--     032 (sample-content seeds)
--   * Ends with the generic increment() RPC the app calls but no migration
--     ever defined, then storage buckets (avatars, artisan-inbox, bronnen)
--
-- SAFE TO RE-RUN: every statement is idempotent.
-- Apply in Supabase Dashboard -> SQL Editor -> paste whole file -> Run.
-- ============================================================================


-- ================================================================
-- SOURCE: supabase/migrations/002_calendar_event_metadata.sql
-- ================================================================
-- Preserve the existing calendar API's presentation and planning fields.
-- The base schema intentionally keeps core event fields queryable; this
-- metadata column retains backwards-compatible optional data such as color,
-- recurrence and the source test week.
DO $guard$
DECLARE
  v_step INT := 1;
  v_snip TEXT := 'ALTER TABLE public.calendar_events ADD COLUMN IF NOT EXISTS metadata JSONB NOT NULL DEFAULT ''{}''::jsonb';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.calendar_events
  ADD COLUMN IF NOT EXISTS metadata JSONB NOT NULL DEFAULT '{}'::jsonb$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ================================================================
-- SOURCE: supabase/migrations/003_test_weeks.sql
-- ================================================================
-- Test-week planning was previously stored only in the local SQLite database.
-- These tables retain its public API model while moving ownership enforcement
-- to Supabase Row Level Security.
DO $guard$
DECLARE
  v_step INT := 2;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS public.test_weeks ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), user_id UUID NOT NULL REF';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS public.test_weeks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT test_weeks_date_order CHECK (end_date >= start_date)
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 3;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_test_weeks_user_start ON public.test_weeks(user_id, start_date)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_test_weeks_user_start ON public.test_weeks(user_id, start_date)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 4;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS public.test_week_subjects ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), test_week_id UUID';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS public.test_week_subjects (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  test_week_id UUID NOT NULL REFERENCES public.test_weeks(id) ON DELETE CASCADE,
  subject_id TEXT NOT NULL,
  subject_name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(test_week_id, subject_id)
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 5;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_test_week_subjects_week ON public.test_week_subjects(test_week_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_test_week_subjects_week ON public.test_week_subjects(test_week_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 6;
  v_snip TEXT := 'ALTER TABLE public.test_weeks ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.test_weeks ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 7;
  v_snip TEXT := 'ALTER TABLE public.test_week_subjects ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.test_week_subjects ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 8;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users manage own test weeks" ON public.test_weeks';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users manage own test weeks" ON public.test_weeks$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 9;
  v_snip TEXT := 'CREATE POLICY "Users manage own test weeks" ON public.test_weeks FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.u';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users manage own test weeks" ON public.test_weeks FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 10;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users manage subjects in own test weeks" ON public.test_week_subjects';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users manage subjects in own test weeks" ON public.test_week_subjects$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 11;
  v_snip TEXT := 'CREATE POLICY "Users manage subjects in own test weeks" ON public.test_week_subjects FOR ALL USING (EXISTS ( SELECT 1 FR';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users manage subjects in own test weeks" ON public.test_week_subjects FOR ALL
  USING (EXISTS (
    SELECT 1 FROM public.test_weeks
    WHERE test_weeks.id = test_week_subjects.test_week_id
      AND test_weeks.user_id = auth.uid()
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.test_weeks
    WHERE test_weeks.id = test_week_subjects.test_week_id
      AND test_weeks.user_id = auth.uid()
  ))$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 12;
  v_snip TEXT := 'DROP TRIGGER IF EXISTS update_test_weeks_updated_at ON public.test_weeks';
BEGIN
  EXECUTE $AETHER$DROP TRIGGER IF EXISTS update_test_weeks_updated_at ON public.test_weeks$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 13;
  v_snip TEXT := 'CREATE TRIGGER update_test_weeks_updated_at BEFORE UPDATE ON public.test_weeks FOR EACH ROW EXECUTE FUNCTION update_upda';
BEGIN
  EXECUTE $AETHER$CREATE TRIGGER update_test_weeks_updated_at BEFORE UPDATE ON public.test_weeks
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ================================================================
-- SOURCE: supabase/migrations/004_create_ai_usage_and_embeddings.sql
-- ================================================================
-- Migration: AI Usage tracking and Embeddings for RAG

-- Enable pgvector extension
DO $guard$
DECLARE
  v_step INT := 14;
  v_snip TEXT := 'CREATE EXTENSION IF NOT EXISTS vector';
BEGIN
  EXECUTE $AETHER$CREATE EXTENSION IF NOT EXISTS vector$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Create ai_usage table for tracking API usage
DO $guard$
DECLARE
  v_step INT := 15;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS ai_usage ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), user_id UUID REFERENCES auth.users';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS ai_usage (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('generate_cards', 'tutor_chat', 'summarize', 'embedding')),
  model_used TEXT,
  tokens_in INTEGER DEFAULT 0,
  tokens_out INTEGER DEFAULT 0,
  provider TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Enable RLS
DO $guard$
DECLARE
  v_step INT := 16;
  v_snip TEXT := 'ALTER TABLE ai_usage ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE ai_usage ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- RLS Policies for ai_usage
DO $guard$
DECLARE
  v_step INT := 17;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can view own usage" ON ai_usage';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can view own usage" ON ai_usage$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 18;
  v_snip TEXT := 'CREATE POLICY "Users can view own usage" ON ai_usage FOR SELECT USING (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can view own usage" ON ai_usage
  FOR SELECT
  USING (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 19;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can insert own usage" ON ai_usage';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can insert own usage" ON ai_usage$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 20;
  v_snip TEXT := 'CREATE POLICY "Users can insert own usage" ON ai_usage FOR INSERT WITH CHECK (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can insert own usage" ON ai_usage
  FOR INSERT
  WITH CHECK (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 21;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Service role full access" ON ai_usage';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Service role full access" ON ai_usage$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 22;
  v_snip TEXT := 'CREATE POLICY "Service role full access" ON ai_usage FOR ALL USING (auth.role() = ''service_role'')';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Service role full access" ON ai_usage
  FOR ALL
  USING (auth.role() = 'service_role')$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Index for fast daily usage queries
DO $guard$
DECLARE
  v_step INT := 23;
  v_snip TEXT := 'DROP INDEX IF EXISTS idx_ai_usage_user_date';
BEGIN
  EXECUTE $AETHER$DROP INDEX IF EXISTS idx_ai_usage_user_date$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 24;
  v_snip TEXT := 'CREATE INDEX idx_ai_usage_user_date ON ai_usage(user_id, created_at DESC)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX idx_ai_usage_user_date ON ai_usage(user_id, created_at DESC)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 25;
  v_snip TEXT := 'DROP INDEX IF EXISTS idx_ai_usage_action';
BEGIN
  EXECUTE $AETHER$DROP INDEX IF EXISTS idx_ai_usage_action$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 26;
  v_snip TEXT := 'CREATE INDEX idx_ai_usage_action ON ai_usage(action, created_at DESC)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX idx_ai_usage_action ON ai_usage(action, created_at DESC)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Create embeddings table for RAG
DO $guard$
DECLARE
  v_step INT := 27;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS embeddings ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), user_id UUID REFERENCES auth.use';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS embeddings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  source_type TEXT NOT NULL CHECK (source_type IN ('flashcard', 'note', 'lesson', 'study_set')),
  source_id UUID NOT NULL,
  content TEXT NOT NULL,
  embedding vector(1536),
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Enable RLS
DO $guard$
DECLARE
  v_step INT := 28;
  v_snip TEXT := 'ALTER TABLE embeddings ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE embeddings ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- RLS Policies for embeddings
DO $guard$
DECLARE
  v_step INT := 29;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can view own embeddings" ON embeddings';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can view own embeddings" ON embeddings$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 30;
  v_snip TEXT := 'CREATE POLICY "Users can view own embeddings" ON embeddings FOR SELECT USING (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can view own embeddings" ON embeddings
  FOR SELECT
  USING (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 31;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can insert own embeddings" ON embeddings';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can insert own embeddings" ON embeddings$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 32;
  v_snip TEXT := 'CREATE POLICY "Users can insert own embeddings" ON embeddings FOR INSERT WITH CHECK (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can insert own embeddings" ON embeddings
  FOR INSERT
  WITH CHECK (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 33;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can update own embeddings" ON embeddings';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can update own embeddings" ON embeddings$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 34;
  v_snip TEXT := 'CREATE POLICY "Users can update own embeddings" ON embeddings FOR UPDATE USING (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can update own embeddings" ON embeddings
  FOR UPDATE
  USING (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 35;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can delete own embeddings" ON embeddings';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can delete own embeddings" ON embeddings$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 36;
  v_snip TEXT := 'CREATE POLICY "Users can delete own embeddings" ON embeddings FOR DELETE USING (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can delete own embeddings" ON embeddings
  FOR DELETE
  USING (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 37;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Service role full access" ON embeddings';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Service role full access" ON embeddings$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 38;
  v_snip TEXT := 'CREATE POLICY "Service role full access" ON embeddings FOR ALL USING (auth.role() = ''service_role'')';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Service role full access" ON embeddings
  FOR ALL
  USING (auth.role() = 'service_role')$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Create IVFFlat index for fast similarity search
-- Note: IVFFlat requires existing data. Create after initial embeddings are added.
-- CREATE INDEX embeddings_vector_idx ON embeddings 
-- USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

-- Create index for source lookups
DO $guard$
DECLARE
  v_step INT := 39;
  v_snip TEXT := 'DROP INDEX IF EXISTS idx_embeddings_source';
BEGIN
  EXECUTE $AETHER$DROP INDEX IF EXISTS idx_embeddings_source$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 40;
  v_snip TEXT := 'CREATE INDEX idx_embeddings_source ON embeddings(source_type, source_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX idx_embeddings_source ON embeddings(source_type, source_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 41;
  v_snip TEXT := 'DROP INDEX IF EXISTS idx_embeddings_user';
BEGIN
  EXECUTE $AETHER$DROP INDEX IF EXISTS idx_embeddings_user$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 42;
  v_snip TEXT := 'CREATE INDEX idx_embeddings_user ON embeddings(user_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX idx_embeddings_user ON embeddings(user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Create function for similarity search
DO $guard$
DECLARE
  v_step INT := 43;
  v_snip TEXT := 'CREATE OR REPLACE FUNCTION match_embeddings( query_embedding vector(1536), match_user_id UUID, match_threshold FLOAT DEF';
BEGIN
  EXECUTE $AETHER$CREATE OR REPLACE FUNCTION match_embeddings(
  query_embedding vector(1536),
  match_user_id UUID,
  match_threshold FLOAT DEFAULT 0.7,
  match_count INT DEFAULT 5
)
RETURNS TABLE (
  id UUID,
  source_type TEXT,
  source_id UUID,
  content TEXT,
  metadata JSONB,
  similarity FLOAT
)
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT
    e.id,
    e.source_type,
    e.source_id,
    e.content,
    e.metadata,
    1 - (e.embedding <=> query_embedding) AS similarity
  FROM embeddings e
  WHERE e.user_id = match_user_id
    AND 1 - (e.embedding <=> query_embedding) > match_threshold
  ORDER BY e.embedding <=> query_embedding
  LIMIT match_count;
END;
$$$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Create user_settings table for BYOK keys (encrypted)
DO $guard$
DECLARE
  v_step INT := 44;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS user_settings ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), user_id UUID REFERENCES auth.';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS user_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE NOT NULL,
  settings JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Enable RLS
DO $guard$
DECLARE
  v_step INT := 45;
  v_snip TEXT := 'ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- RLS Policies for user_settings
DO $guard$
DECLARE
  v_step INT := 46;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can view own settings" ON user_settings';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can view own settings" ON user_settings$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 47;
  v_snip TEXT := 'CREATE POLICY "Users can view own settings" ON user_settings FOR SELECT USING (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can view own settings" ON user_settings
  FOR SELECT
  USING (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 48;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can insert own settings" ON user_settings';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can insert own settings" ON user_settings$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 49;
  v_snip TEXT := 'CREATE POLICY "Users can insert own settings" ON user_settings FOR INSERT WITH CHECK (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can insert own settings" ON user_settings
  FOR INSERT
  WITH CHECK (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 50;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can update own settings" ON user_settings';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can update own settings" ON user_settings$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 51;
  v_snip TEXT := 'CREATE POLICY "Users can update own settings" ON user_settings FOR UPDATE USING (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can update own settings" ON user_settings
  FOR UPDATE
  USING (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 52;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Service role full access" ON user_settings';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Service role full access" ON user_settings$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 53;
  v_snip TEXT := 'CREATE POLICY "Service role full access" ON user_settings FOR ALL USING (auth.role() = ''service_role'')';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Service role full access" ON user_settings
  FOR ALL
  USING (auth.role() = 'service_role')$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Updated_at trigger
DO $guard$
DECLARE
  v_step INT := 54;
  v_snip TEXT := 'CREATE OR REPLACE FUNCTION update_user_settings_updated_at() RETURNS TRIGGER AS $$ BEGIN NEW.updated_at = NOW(); RETURN ';
BEGIN
  EXECUTE $AETHER$CREATE OR REPLACE FUNCTION update_user_settings_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 55;
  v_snip TEXT := 'DROP TRIGGER IF EXISTS user_settings_updated_at ON user_settings';
BEGIN
  EXECUTE $AETHER$DROP TRIGGER IF EXISTS user_settings_updated_at ON user_settings$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 56;
  v_snip TEXT := 'CREATE TRIGGER user_settings_updated_at BEFORE UPDATE ON user_settings FOR EACH ROW EXECUTE FUNCTION update_user_setting';
BEGIN
  EXECUTE $AETHER$CREATE TRIGGER user_settings_updated_at
  BEFORE UPDATE ON user_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_user_settings_updated_at()$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Create helper function to get daily usage count
DO $guard$
DECLARE
  v_step INT := 57;
  v_snip TEXT := 'CREATE OR REPLACE FUNCTION get_daily_ai_usage( p_user_id UUID, p_action TEXT, p_date DATE DEFAULT CURRENT_DATE ) RETURNS';
BEGIN
  EXECUTE $AETHER$CREATE OR REPLACE FUNCTION get_daily_ai_usage(
  p_user_id UUID,
  p_action TEXT,
  p_date DATE DEFAULT CURRENT_DATE
)
RETURNS INTEGER
LANGUAGE plpgsql
AS $$
DECLARE
  usage_count INTEGER;
BEGIN
  SELECT COUNT(*)
  INTO usage_count
  FROM ai_usage
  WHERE user_id = p_user_id
    AND action = p_action
    AND DATE(created_at) = p_date;
  
  RETURN usage_count;
END;
$$$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ================================================================
-- SOURCE: supabase/migrations/004_workspace_items.sql
-- ================================================================
-- ============================================================================
-- TABLE: workspace_items (Obsidian-style file tree for Notes)
-- ============================================================================
DO $guard$
DECLARE
  v_step INT := 58;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS public.workspace_items ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), user_id UUID NOT NUL';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS public.workspace_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('map', 'page')),
  parent_id UUID REFERENCES public.workspace_items(id) ON DELETE CASCADE,
  order_index INTEGER NOT NULL DEFAULT 0,
  content JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Indexes for fast tree queries
DO $guard$
DECLARE
  v_step INT := 59;
  v_snip TEXT := 'DROP INDEX IF EXISTS idx_workspace_items_user_id';
BEGIN
  EXECUTE $AETHER$DROP INDEX IF EXISTS idx_workspace_items_user_id$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 60;
  v_snip TEXT := 'CREATE INDEX idx_workspace_items_user_id ON public.workspace_items(user_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX idx_workspace_items_user_id ON public.workspace_items(user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 61;
  v_snip TEXT := 'DROP INDEX IF EXISTS idx_workspace_items_parent_id';
BEGIN
  EXECUTE $AETHER$DROP INDEX IF EXISTS idx_workspace_items_parent_id$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 62;
  v_snip TEXT := 'CREATE INDEX idx_workspace_items_parent_id ON public.workspace_items(parent_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX idx_workspace_items_parent_id ON public.workspace_items(parent_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 63;
  v_snip TEXT := 'DROP INDEX IF EXISTS idx_workspace_items_order';
BEGIN
  EXECUTE $AETHER$DROP INDEX IF EXISTS idx_workspace_items_order$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 64;
  v_snip TEXT := 'CREATE INDEX idx_workspace_items_order ON public.workspace_items(user_id, parent_id, order_index)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX idx_workspace_items_order ON public.workspace_items(user_id, parent_id, order_index)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Enable RLS
DO $guard$
DECLARE
  v_step INT := 65;
  v_snip TEXT := 'ALTER TABLE public.workspace_items ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.workspace_items ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- RLS Policies
DO $guard$
DECLARE
  v_step INT := 66;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can view own workspace items" ON public.workspace_items';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can view own workspace items" ON public.workspace_items$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 67;
  v_snip TEXT := 'CREATE POLICY "Users can view own workspace items" ON public.workspace_items FOR SELECT USING (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can view own workspace items" ON public.workspace_items FOR SELECT
  USING (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 68;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can insert own workspace items" ON public.workspace_items';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can insert own workspace items" ON public.workspace_items$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 69;
  v_snip TEXT := 'CREATE POLICY "Users can insert own workspace items" ON public.workspace_items FOR INSERT WITH CHECK (auth.uid() = user_';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can insert own workspace items" ON public.workspace_items FOR INSERT
  WITH CHECK (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 70;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can update own workspace items" ON public.workspace_items';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can update own workspace items" ON public.workspace_items$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 71;
  v_snip TEXT := 'CREATE POLICY "Users can update own workspace items" ON public.workspace_items FOR UPDATE USING (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can update own workspace items" ON public.workspace_items FOR UPDATE
  USING (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 72;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can delete own workspace items" ON public.workspace_items';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can delete own workspace items" ON public.workspace_items$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 73;
  v_snip TEXT := 'CREATE POLICY "Users can delete own workspace items" ON public.workspace_items FOR DELETE USING (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can delete own workspace items" ON public.workspace_items FOR DELETE
  USING (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Trigger for updated_at
DO $guard$
DECLARE
  v_step INT := 74;
  v_snip TEXT := 'DROP TRIGGER IF EXISTS update_workspace_items_updated_at ON public.workspace_items';
BEGIN
  EXECUTE $AETHER$DROP TRIGGER IF EXISTS update_workspace_items_updated_at ON public.workspace_items$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 75;
  v_snip TEXT := 'CREATE TRIGGER update_workspace_items_updated_at BEFORE UPDATE ON public.workspace_items FOR EACH ROW EXECUTE FUNCTION u';
BEGIN
  EXECUTE $AETHER$CREATE TRIGGER update_workspace_items_updated_at BEFORE UPDATE ON public.workspace_items
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ================================================================
-- SOURCE: supabase/migrations/005_public_library_and_ratings.sql
-- ================================================================
-- Migration: Public Library, Clone tracking, and Ratings

-- Add public library columns to study_sets
DO $guard$
DECLARE
  v_step INT := 76;
  v_snip TEXT := 'ALTER TABLE study_sets ADD COLUMN IF NOT EXISTS is_public BOOLEAN DEFAULT FALSE, ADD COLUMN IF NOT EXISTS clone_count IN';
BEGIN
  EXECUTE $AETHER$ALTER TABLE study_sets 
ADD COLUMN IF NOT EXISTS is_public BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS clone_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS rating_avg FLOAT DEFAULT 0,
ADD COLUMN IF NOT EXISTS rating_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS cloned_from UUID REFERENCES study_sets(id) ON DELETE SET NULL$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Create index for public sets
DO $guard$
DECLARE
  v_step INT := 77;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_study_sets_public ON study_sets(is_public, created_at DESC)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_study_sets_public ON study_sets(is_public, created_at DESC)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 78;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_study_sets_clone_count ON study_sets(clone_count DESC)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_study_sets_clone_count ON study_sets(clone_count DESC)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Create deck_ratings table
DO $guard$
DECLARE
  v_step INT := 79;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS deck_ratings ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), deck_id UUID REFERENCES study_';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS deck_ratings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  deck_id UUID REFERENCES study_sets(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  rating INTEGER CHECK (rating >= 1 AND rating <= 5) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(deck_id, user_id)
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Enable RLS
DO $guard$
DECLARE
  v_step INT := 80;
  v_snip TEXT := 'ALTER TABLE deck_ratings ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE deck_ratings ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- RLS Policies for deck_ratings
DO $guard$
DECLARE
  v_step INT := 81;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can view all ratings" ON deck_ratings';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can view all ratings" ON deck_ratings$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 82;
  v_snip TEXT := 'CREATE POLICY "Users can view all ratings" ON deck_ratings FOR SELECT USING (true)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can view all ratings" ON deck_ratings
  FOR SELECT
  USING (true)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 83;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can insert own ratings" ON deck_ratings';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can insert own ratings" ON deck_ratings$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 84;
  v_snip TEXT := 'CREATE POLICY "Users can insert own ratings" ON deck_ratings FOR INSERT WITH CHECK (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can insert own ratings" ON deck_ratings
  FOR INSERT
  WITH CHECK (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 85;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can update own ratings" ON deck_ratings';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can update own ratings" ON deck_ratings$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 86;
  v_snip TEXT := 'CREATE POLICY "Users can update own ratings" ON deck_ratings FOR UPDATE USING (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can update own ratings" ON deck_ratings
  FOR UPDATE
  USING (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 87;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can delete own ratings" ON deck_ratings';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can delete own ratings" ON deck_ratings$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 88;
  v_snip TEXT := 'CREATE POLICY "Users can delete own ratings" ON deck_ratings FOR DELETE USING (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can delete own ratings" ON deck_ratings
  FOR DELETE
  USING (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 89;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Service role full access" ON deck_ratings';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Service role full access" ON deck_ratings$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 90;
  v_snip TEXT := 'CREATE POLICY "Service role full access" ON deck_ratings FOR ALL USING (auth.role() = ''service_role'')';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Service role full access" ON deck_ratings
  FOR ALL
  USING (auth.role() = 'service_role')$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Index for ratings
DO $guard$
DECLARE
  v_step INT := 91;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_deck_ratings_deck ON deck_ratings(deck_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_deck_ratings_deck ON deck_ratings(deck_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 92;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_deck_ratings_user ON deck_ratings(user_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_deck_ratings_user ON deck_ratings(user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Update RLS policies for study_sets to allow public access
-- Drop existing SELECT policy if it exists
DO $guard$
DECLARE
  v_step INT := 93;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can view own sets" ON study_sets';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can view own sets" ON study_sets$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Create new SELECT policy: own sets + public sets
DO $guard$
DECLARE
  v_step INT := 94;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can view own and public sets" ON study_sets';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can view own and public sets" ON study_sets$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 95;
  v_snip TEXT := 'CREATE POLICY "Users can view own and public sets" ON study_sets FOR SELECT USING ( auth.uid() = user_id OR is_public = ';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can view own and public sets" ON study_sets
  FOR SELECT
  USING (
    auth.uid() = user_id OR is_public = TRUE
  )$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Create UPDATE policy: users can update their own sets
DO $guard$
DECLARE
  v_step INT := 96;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can update own sets" ON study_sets';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can update own sets" ON study_sets$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 97;
  v_snip TEXT := 'CREATE POLICY "Users can update own sets" ON study_sets FOR UPDATE USING (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can update own sets" ON study_sets
  FOR UPDATE
  USING (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Function to update rating averages
DO $guard$
DECLARE
  v_step INT := 98;
  v_snip TEXT := 'CREATE OR REPLACE FUNCTION update_deck_rating_stats() RETURNS TRIGGER AS $$ BEGIN -- Update the study_set with new ratin';
BEGIN
  EXECUTE $AETHER$CREATE OR REPLACE FUNCTION update_deck_rating_stats()
RETURNS TRIGGER AS $$
BEGIN
  -- Update the study_set with new rating stats
  UPDATE study_sets
  SET 
    rating_avg = (
      SELECT AVG(rating)::FLOAT 
      FROM deck_ratings 
      WHERE deck_id = NEW.deck_id
    ),
    rating_count = (
      SELECT COUNT(*) 
      FROM deck_ratings 
      WHERE deck_id = NEW.deck_id
    )
  WHERE id = NEW.deck_id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Trigger to update stats on rating insert/update/delete
DO $guard$
DECLARE
  v_step INT := 99;
  v_snip TEXT := 'DROP TRIGGER IF EXISTS deck_rating_stats_trigger ON deck_ratings';
BEGIN
  EXECUTE $AETHER$DROP TRIGGER IF EXISTS deck_rating_stats_trigger ON deck_ratings$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 100;
  v_snip TEXT := 'CREATE TRIGGER deck_rating_stats_trigger AFTER INSERT OR UPDATE OR DELETE ON deck_ratings FOR EACH ROW EXECUTE FUNCTION ';
BEGIN
  EXECUTE $AETHER$CREATE TRIGGER deck_rating_stats_trigger
  AFTER INSERT OR UPDATE OR DELETE ON deck_ratings
  FOR EACH ROW
  EXECUTE FUNCTION update_deck_rating_stats()$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Function to clone a study set (transaction)
DO $guard$
DECLARE
  v_step INT := 101;
  v_snip TEXT := 'CREATE OR REPLACE FUNCTION clone_study_set( original_deck_id UUID, new_user_id UUID ) RETURNS UUID AS $$ DECLARE origina';
BEGIN
  EXECUTE $AETHER$CREATE OR REPLACE FUNCTION clone_study_set(
  original_deck_id UUID,
  new_user_id UUID
)
RETURNS UUID AS $$
DECLARE
  original_deck RECORD;
  new_deck_id UUID;
  card RECORD;
BEGIN
  -- Fetch original deck
  SELECT * INTO original_deck
  FROM study_sets
  WHERE id = original_deck_id AND is_public = TRUE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Deck not found or not public';
  END IF;

  -- Create new deck
  INSERT INTO study_sets (
    user_id, 
    subject_id, 
    title, 
    description, 
    is_public,
    cloned_from
  )
  VALUES (
    new_user_id,
    original_deck.subject_id,
    original_deck.title || ' (gekopieerd)',
    original_deck.description,
    FALSE,
    original_deck_id
  )
  RETURNING id INTO new_deck_id;

  -- Copy all flashcards
  FOR card IN 
    SELECT * FROM flashcards WHERE study_set_id = original_deck_id
  LOOP
    INSERT INTO flashcards (
      study_set_id,
      front,
      back,
      source_text,
      position
    )
    VALUES (
      new_deck_id,
      card.front,
      card.back,
      card.source_text,
      card.position
    );
  END LOOP;

  -- Increment clone count on original
  UPDATE study_sets
  SET clone_count = clone_count + 1
  WHERE id = original_deck_id;

  RETURN new_deck_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ================================================================
-- SOURCE: supabase/migrations/007_templates.sql
-- ================================================================
-- Templates System
-- Allows users to save and instantiate workspace templates

DO $guard$
DECLARE
  v_step INT := 102;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS user_templates ( id UUID PRIMARY KEY DEFAULT gen_random_uuid(), user_id UUID REFERENCES auth.';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS user_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  structure JSONB NOT NULL, -- Full workspace structure: pages, databases, blocks, etc.
  is_public BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Index for quick template lookup
DO $guard$
DECLARE
  v_step INT := 103;
  v_snip TEXT := 'DROP INDEX IF EXISTS idx_user_templates_user';
BEGIN
  EXECUTE $AETHER$DROP INDEX IF EXISTS idx_user_templates_user$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 104;
  v_snip TEXT := 'CREATE INDEX idx_user_templates_user ON user_templates(user_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX idx_user_templates_user ON user_templates(user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- RLS Policies
DO $guard$
DECLARE
  v_step INT := 105;
  v_snip TEXT := 'ALTER TABLE user_templates ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE user_templates ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 106;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can view own templates" ON user_templates';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can view own templates" ON user_templates$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 107;
  v_snip TEXT := 'CREATE POLICY "Users can view own templates" ON user_templates FOR SELECT USING (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can view own templates" ON user_templates FOR SELECT USING (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 108;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can create own templates" ON user_templates';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can create own templates" ON user_templates$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 109;
  v_snip TEXT := 'CREATE POLICY "Users can create own templates" ON user_templates FOR INSERT WITH CHECK (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can create own templates" ON user_templates FOR INSERT WITH CHECK (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 110;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can update own templates" ON user_templates';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can update own templates" ON user_templates$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 111;
  v_snip TEXT := 'CREATE POLICY "Users can update own templates" ON user_templates FOR UPDATE USING (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can update own templates" ON user_templates FOR UPDATE USING (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 112;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can delete own templates" ON user_templates';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can delete own templates" ON user_templates$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 113;
  v_snip TEXT := 'CREATE POLICY "Users can delete own templates" ON user_templates FOR DELETE USING (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can delete own templates" ON user_templates FOR DELETE USING (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Allow viewing public templates
DO $guard$
DECLARE
  v_step INT := 114;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Anyone can view public templates" ON user_templates';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Anyone can view public templates" ON user_templates$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 115;
  v_snip TEXT := 'CREATE POLICY "Anyone can view public templates" ON user_templates FOR SELECT USING (is_public = true)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Anyone can view public templates" ON user_templates FOR SELECT USING (is_public = true)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ================================================================
-- SOURCE: supabase/migrations/008_tasks.sql
-- ================================================================
-- ============================================================================
-- TABLE: tasks (Planner/Kanban board tasks)
-- ============================================================================
DO $guard$
DECLARE
  v_step INT := 116;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS public.tasks ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), user_id UUID NOT NULL REFERENC';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS public.tasks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  status TEXT NOT NULL CHECK (status IN ('todo', 'in_progress', 'review', 'done')),
  subject TEXT,
  due_date DATE,
  priority TEXT DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Indexes
DO $guard$
DECLARE
  v_step INT := 117;
  v_snip TEXT := 'DROP INDEX IF EXISTS idx_tasks_user_id';
BEGIN
  EXECUTE $AETHER$DROP INDEX IF EXISTS idx_tasks_user_id$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 118;
  v_snip TEXT := 'CREATE INDEX idx_tasks_user_id ON public.tasks(user_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX idx_tasks_user_id ON public.tasks(user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 119;
  v_snip TEXT := 'DROP INDEX IF EXISTS idx_tasks_status';
BEGIN
  EXECUTE $AETHER$DROP INDEX IF EXISTS idx_tasks_status$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 120;
  v_snip TEXT := 'CREATE INDEX idx_tasks_status ON public.tasks(status)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX idx_tasks_status ON public.tasks(status)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 121;
  v_snip TEXT := 'DROP INDEX IF EXISTS idx_tasks_due_date';
BEGIN
  EXECUTE $AETHER$DROP INDEX IF EXISTS idx_tasks_due_date$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 122;
  v_snip TEXT := 'CREATE INDEX idx_tasks_due_date ON public.tasks(due_date)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX idx_tasks_due_date ON public.tasks(due_date)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 123;
  v_snip TEXT := 'DROP INDEX IF EXISTS idx_tasks_priority';
BEGIN
  EXECUTE $AETHER$DROP INDEX IF EXISTS idx_tasks_priority$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 124;
  v_snip TEXT := 'CREATE INDEX idx_tasks_priority ON public.tasks(priority)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX idx_tasks_priority ON public.tasks(priority)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Enable RLS
DO $guard$
DECLARE
  v_step INT := 125;
  v_snip TEXT := 'ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- RLS Policies
DO $guard$
DECLARE
  v_step INT := 126;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can view own tasks" ON public.tasks';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can view own tasks" ON public.tasks$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 127;
  v_snip TEXT := 'CREATE POLICY "Users can view own tasks" ON public.tasks FOR SELECT USING (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can view own tasks" ON public.tasks FOR SELECT
  USING (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 128;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can insert own tasks" ON public.tasks';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can insert own tasks" ON public.tasks$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 129;
  v_snip TEXT := 'CREATE POLICY "Users can insert own tasks" ON public.tasks FOR INSERT WITH CHECK (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can insert own tasks" ON public.tasks FOR INSERT
  WITH CHECK (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 130;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can update own tasks" ON public.tasks';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can update own tasks" ON public.tasks$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 131;
  v_snip TEXT := 'CREATE POLICY "Users can update own tasks" ON public.tasks FOR UPDATE USING (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can update own tasks" ON public.tasks FOR UPDATE
  USING (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 132;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can delete own tasks" ON public.tasks';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can delete own tasks" ON public.tasks$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 133;
  v_snip TEXT := 'CREATE POLICY "Users can delete own tasks" ON public.tasks FOR DELETE USING (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can delete own tasks" ON public.tasks FOR DELETE
  USING (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Trigger for updated_at
DO $guard$
DECLARE
  v_step INT := 134;
  v_snip TEXT := 'DROP TRIGGER IF EXISTS update_tasks_updated_at ON public.tasks';
BEGIN
  EXECUTE $AETHER$DROP TRIGGER IF EXISTS update_tasks_updated_at ON public.tasks$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 135;
  v_snip TEXT := 'CREATE TRIGGER update_tasks_updated_at BEFORE UPDATE ON public.tasks FOR EACH ROW EXECUTE FUNCTION update_updated_at_col';
BEGIN
  EXECUTE $AETHER$CREATE TRIGGER update_tasks_updated_at BEFORE UPDATE ON public.tasks
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;


-- ================================================================
-- SOURCE: supabase/migrations/009_grades.sql
-- ================================================================
-- ============================================================================
-- TABLE: grades (Student grades and test results)
-- ============================================================================
DO $guard$
DECLARE
  v_step INT := 136;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS public.grades ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), user_id UUID NOT NULL REFEREN';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS public.grades (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  subject_id UUID REFERENCES public.subjects(id) ON DELETE SET NULL,
  subject_name TEXT NOT NULL,
  teacher_name TEXT,
  test_name TEXT NOT NULL,
  grade DECIMAL(3,1) NOT NULL CHECK (grade >= 1 AND grade <= 10),
  weight DECIMAL(3,2) DEFAULT 1.0,
  period INTEGER CHECK (period IN (1, 2, 3, 4)),
  test_date DATE,
  target_grade DECIMAL(3,1) CHECK (target_grade >= 1 AND target_grade <= 10),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Indexes
DO $guard$
DECLARE
  v_step INT := 137;
  v_snip TEXT := 'DROP INDEX IF EXISTS idx_grades_user_id';
BEGIN
  EXECUTE $AETHER$DROP INDEX IF EXISTS idx_grades_user_id$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 138;
  v_snip TEXT := 'CREATE INDEX idx_grades_user_id ON public.grades(user_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX idx_grades_user_id ON public.grades(user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 139;
  v_snip TEXT := 'DROP INDEX IF EXISTS idx_grades_subject_id';
BEGIN
  EXECUTE $AETHER$DROP INDEX IF EXISTS idx_grades_subject_id$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 140;
  v_snip TEXT := 'CREATE INDEX idx_grades_subject_id ON public.grades(subject_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX idx_grades_subject_id ON public.grades(subject_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 141;
  v_snip TEXT := 'DROP INDEX IF EXISTS idx_grades_period';
BEGIN
  EXECUTE $AETHER$DROP INDEX IF EXISTS idx_grades_period$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 142;
  v_snip TEXT := 'CREATE INDEX idx_grades_period ON public.grades(period)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX idx_grades_period ON public.grades(period)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 143;
  v_snip TEXT := 'DROP INDEX IF EXISTS idx_grades_test_date';
BEGIN
  EXECUTE $AETHER$DROP INDEX IF EXISTS idx_grades_test_date$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 144;
  v_snip TEXT := 'CREATE INDEX idx_grades_test_date ON public.grades(test_date)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX idx_grades_test_date ON public.grades(test_date)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Enable RLS
DO $guard$
DECLARE
  v_step INT := 145;
  v_snip TEXT := 'ALTER TABLE public.grades ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.grades ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- RLS Policies
DO $guard$
DECLARE
  v_step INT := 146;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can view own grades" ON public.grades';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can view own grades" ON public.grades$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 147;
  v_snip TEXT := 'CREATE POLICY "Users can view own grades" ON public.grades FOR SELECT USING (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can view own grades" ON public.grades FOR SELECT
  USING (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 148;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can insert own grades" ON public.grades';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can insert own grades" ON public.grades$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 149;
  v_snip TEXT := 'CREATE POLICY "Users can insert own grades" ON public.grades FOR INSERT WITH CHECK (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can insert own grades" ON public.grades FOR INSERT
  WITH CHECK (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 150;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can update own grades" ON public.grades';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can update own grades" ON public.grades$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 151;
  v_snip TEXT := 'CREATE POLICY "Users can update own grades" ON public.grades FOR UPDATE USING (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can update own grades" ON public.grades FOR UPDATE
  USING (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 152;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can delete own grades" ON public.grades';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can delete own grades" ON public.grades$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 153;
  v_snip TEXT := 'CREATE POLICY "Users can delete own grades" ON public.grades FOR DELETE USING (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can delete own grades" ON public.grades FOR DELETE
  USING (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Trigger for updated_at
DO $guard$
DECLARE
  v_step INT := 154;
  v_snip TEXT := 'DROP TRIGGER IF EXISTS update_grades_updated_at ON public.grades';
BEGIN
  EXECUTE $AETHER$DROP TRIGGER IF EXISTS update_grades_updated_at ON public.grades$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 155;
  v_snip TEXT := 'CREATE TRIGGER update_grades_updated_at BEFORE UPDATE ON public.grades FOR EACH ROW EXECUTE FUNCTION update_updated_at_c';
BEGIN
  EXECUTE $AETHER$CREATE TRIGGER update_grades_updated_at BEFORE UPDATE ON public.grades
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;


-- ================================================================
-- SOURCE: supabase/migrations/010_add_avatar_url.sql
-- ================================================================
-- ============================================================================
-- Add avatar_url to users table if not exists
-- ============================================================================
DO $guard$
DECLARE
  v_step INT := 156;
  v_snip TEXT := 'ALTER TABLE public.users ADD COLUMN IF NOT EXISTS avatar_url TEXT';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.users 
  ADD COLUMN IF NOT EXISTS avatar_url TEXT$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ================================================================
-- SOURCE: supabase/migrations/012_artisan_queue.sql
-- ================================================================
-- Artisan AI Queue Table
-- Tracks user uploads for the "Wizard of Oz" AI processing workflow

DO $guard$
DECLARE
  v_step INT := 157;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS artisan_queue ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), user_id UUID REFERENCES auth.';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS artisan_queue (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  file_size BIGINT NOT NULL,
  storage_path TEXT NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
  result_deck_id UUID REFERENCES study_sets(id) ON DELETE SET NULL,
  result_json JSONB,
  error_message TEXT,
  request_type TEXT DEFAULT 'flashcards' CHECK (request_type IN ('flashcards', 'podcast', 'both')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  completed_at TIMESTAMP WITH TIME ZONE
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Indexes for efficient queries
DO $guard$
DECLARE
  v_step INT := 158;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_artisan_queue_user_id ON artisan_queue(user_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_artisan_queue_user_id ON artisan_queue(user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 159;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_artisan_queue_status ON artisan_queue(status)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_artisan_queue_status ON artisan_queue(status)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 160;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_artisan_queue_created_at ON artisan_queue(created_at DESC)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_artisan_queue_created_at ON artisan_queue(created_at DESC)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Update timestamp trigger
DO $guard$
DECLARE
  v_step INT := 161;
  v_snip TEXT := 'CREATE OR REPLACE FUNCTION update_artisan_queue_updated_at() RETURNS TRIGGER AS $$ BEGIN NEW.updated_at = NOW(); RETURN ';
BEGIN
  EXECUTE $AETHER$CREATE OR REPLACE FUNCTION update_artisan_queue_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 162;
  v_snip TEXT := 'DROP TRIGGER IF EXISTS trigger_update_artisan_queue_updated_at ON artisan_queue';
BEGIN
  EXECUTE $AETHER$DROP TRIGGER IF EXISTS trigger_update_artisan_queue_updated_at ON artisan_queue$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 163;
  v_snip TEXT := 'CREATE TRIGGER trigger_update_artisan_queue_updated_at BEFORE UPDATE ON artisan_queue FOR EACH ROW EXECUTE FUNCTION upda';
BEGIN
  EXECUTE $AETHER$CREATE TRIGGER trigger_update_artisan_queue_updated_at
  BEFORE UPDATE ON artisan_queue
  FOR EACH ROW
  EXECUTE FUNCTION update_artisan_queue_updated_at()$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Enable RLS
DO $guard$
DECLARE
  v_step INT := 164;
  v_snip TEXT := 'ALTER TABLE artisan_queue ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE artisan_queue ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Users can view their own queue entries
DO $guard$
DECLARE
  v_step INT := 165;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can view own artisan queue" ON artisan_queue';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can view own artisan queue" ON artisan_queue$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 166;
  v_snip TEXT := 'CREATE POLICY "Users can view own artisan queue" ON artisan_queue FOR SELECT USING (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can view own artisan queue" ON artisan_queue FOR SELECT
  USING (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Users can insert their own queue entries
DO $guard$
DECLARE
  v_step INT := 167;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can insert own artisan queue" ON artisan_queue';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can insert own artisan queue" ON artisan_queue$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 168;
  v_snip TEXT := 'CREATE POLICY "Users can insert own artisan queue" ON artisan_queue FOR INSERT WITH CHECK (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can insert own artisan queue" ON artisan_queue FOR INSERT
  WITH CHECK (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Admin (founder) can view all entries
-- Assumes there's an is_admin column in users table or similar
-- For now, we'll allow service role to manage
DO $guard$
DECLARE
  v_step INT := 169;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Service role can manage artisan queue" ON artisan_queue';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Service role can manage artisan queue" ON artisan_queue$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 170;
  v_snip TEXT := 'CREATE POLICY "Service role can manage artisan queue" ON artisan_queue FOR ALL USING (auth.role() = ''service_role'')';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Service role can manage artisan queue" ON artisan_queue FOR ALL
  USING (auth.role() = 'service_role')$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ================================================================
-- SOURCE: supabase/migrations/014_update_study_sets_for_artisan.sql
-- ================================================================
-- Update study_sets table to support Artisan AI results
-- Adds fields for summary, quizzes, and other AI-generated content

DO $guard$
DECLARE
  v_step INT := 171;
  v_snip TEXT := 'ALTER TABLE public.study_sets ADD COLUMN IF NOT EXISTS is_artisan_generated BOOLEAN DEFAULT FALSE, ADD COLUMN IF NOT EXI';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.study_sets
  ADD COLUMN IF NOT EXISTS is_artisan_generated BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS artisan_summary TEXT,
  ADD COLUMN IF NOT EXISTS artisan_quizzes JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS artisan_source_file TEXT,
  ADD COLUMN IF NOT EXISTS artisan_queue_id UUID REFERENCES public.artisan_queue(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS artisan_generated_at TIMESTAMPTZ$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Index for artisan-generated sets
DO $guard$
DECLARE
  v_step INT := 172;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_study_sets_is_artisan ON public.study_sets(is_artisan_generated) WHERE is_artisan_generat';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_study_sets_is_artisan ON public.study_sets(is_artisan_generated) WHERE is_artisan_generated = TRUE$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 173;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_study_sets_artisan_queue ON public.study_sets(artisan_queue_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_study_sets_artisan_queue ON public.study_sets(artisan_queue_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Add comment
DO $guard$
DECLARE
  v_step INT := 174;
  v_snip TEXT := 'COMMENT ON COLUMN public.study_sets.is_artisan_generated IS ''Whether this set was generated by Artisan AI''';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.study_sets.is_artisan_generated IS 'Whether this set was generated by Artisan AI'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 175;
  v_snip TEXT := 'COMMENT ON COLUMN public.study_sets.artisan_summary IS ''AI-generated summary of the source material''';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.study_sets.artisan_summary IS 'AI-generated summary of the source material'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 176;
  v_snip TEXT := 'COMMENT ON COLUMN public.study_sets.artisan_quizzes IS ''AI-generated quiz questions and answers''';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.study_sets.artisan_quizzes IS 'AI-generated quiz questions and answers'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 177;
  v_snip TEXT := 'COMMENT ON COLUMN public.study_sets.artisan_source_file IS ''Original source file name''';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.study_sets.artisan_source_file IS 'Original source file name'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 178;
  v_snip TEXT := 'COMMENT ON COLUMN public.study_sets.artisan_queue_id IS ''Reference to the artisan queue entry''';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.study_sets.artisan_queue_id IS 'Reference to the artisan queue entry'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 179;
  v_snip TEXT := 'COMMENT ON COLUMN public.study_sets.artisan_generated_at IS ''When the AI generation was completed''';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.study_sets.artisan_generated_at IS 'When the AI generation was completed'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Ensure is_public column exists (it should from original schema)
DO $guard$
DECLARE
  v_step INT := 180;
  v_snip TEXT := 'DO $$ BEGIN IF NOT EXISTS ( SELECT 1 FROM information_schema.columns WHERE table_name = ''study_sets'' AND column_name = ''';
BEGIN
  EXECUTE $AETHER$DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'study_sets' AND column_name = 'is_public'
  ) THEN
    ALTER TABLE public.study_sets ADD COLUMN is_public BOOLEAN DEFAULT FALSE;
  END IF;
END $$$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;




-- ================================================================
-- SOURCE: supabase/migrations/015_gamification_preferences.sql
-- ================================================================
-- Add gamification preferences to users table
-- User can opt-in to gamification features (XP, streaks, etc.)

DO $guard$
DECLARE
  v_step INT := 181;
  v_snip TEXT := 'ALTER TABLE public.users ADD COLUMN IF NOT EXISTS gamification_enabled BOOLEAN DEFAULT FALSE, ADD COLUMN IF NOT EXISTS t';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS gamification_enabled BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS total_xp INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS current_streak INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS longest_streak INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_study_date DATE$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Index for leaderboard queries
DO $guard$
DECLARE
  v_step INT := 182;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_users_total_xp ON public.users(total_xp DESC) WHERE gamification_enabled = TRUE';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_users_total_xp ON public.users(total_xp DESC) WHERE gamification_enabled = TRUE$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Add comment
DO $guard$
DECLARE
  v_step INT := 183;
  v_snip TEXT := 'COMMENT ON COLUMN public.users.gamification_enabled IS ''Whether user has opted into gamification features (XP, streaks, ';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.users.gamification_enabled IS 'Whether user has opted into gamification features (XP, streaks, etc.)'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 184;
  v_snip TEXT := 'COMMENT ON COLUMN public.users.total_xp IS ''Total XP points earned across all activities''';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.users.total_xp IS 'Total XP points earned across all activities'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 185;
  v_snip TEXT := 'COMMENT ON COLUMN public.users.current_streak IS ''Current consecutive days studied''';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.users.current_streak IS 'Current consecutive days studied'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 186;
  v_snip TEXT := 'COMMENT ON COLUMN public.users.longest_streak IS ''Longest streak achieved''';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.users.longest_streak IS 'Longest streak achieved'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 187;
  v_snip TEXT := 'COMMENT ON COLUMN public.users.last_study_date IS ''Last date the user studied''';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.users.last_study_date IS 'Last date the user studied'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ================================================================
-- SOURCE: supabase/migrations/016_planner_subtasks.sql
-- ================================================================
-- Add subtask support to planner tasks
-- Enhances workspace_items table for hierarchical task management

DO $guard$
DECLARE
  v_step INT := 188;
  v_snip TEXT := 'ALTER TABLE public.workspace_items ADD COLUMN IF NOT EXISTS parent_id UUID REFERENCES public.workspace_items(id) ON DELE';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.workspace_items
  ADD COLUMN IF NOT EXISTS parent_id UUID REFERENCES public.workspace_items(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS is_completed BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Index for parent-child relationships
DO $guard$
DECLARE
  v_step INT := 189;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_workspace_items_parent_id ON public.workspace_items(parent_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_workspace_items_parent_id ON public.workspace_items(parent_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 190;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_workspace_items_is_completed ON public.workspace_items(is_completed)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_workspace_items_is_completed ON public.workspace_items(is_completed)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Add comment
DO $guard$
DECLARE
  v_step INT := 191;
  v_snip TEXT := 'COMMENT ON COLUMN public.workspace_items.parent_id IS ''Parent task ID for subtasks (null for top-level tasks)''';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.workspace_items.parent_id IS 'Parent task ID for subtasks (null for top-level tasks)'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 192;
  v_snip TEXT := 'COMMENT ON COLUMN public.workspace_items.is_completed IS ''Whether the task is completed''';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.workspace_items.is_completed IS 'Whether the task is completed'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 193;
  v_snip TEXT := 'COMMENT ON COLUMN public.workspace_items.completed_at IS ''When the task was completed''';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.workspace_items.completed_at IS 'When the task was completed'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ================================================================
-- SOURCE: supabase/migrations/017_recurring_events.sql
-- ================================================================
-- Add recurring events to calendar
-- Enhances calendar_events table for recurring event support

DO $guard$
DECLARE
  v_step INT := 194;
  v_snip TEXT := 'ALTER TABLE public.calendar_events ADD COLUMN IF NOT EXISTS is_recurring BOOLEAN DEFAULT FALSE, ADD COLUMN IF NOT EXISTS';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.calendar_events
  ADD COLUMN IF NOT EXISTS is_recurring BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS recurrence_rule TEXT, -- 'daily', 'weekly', 'monthly', 'yearly'
  ADD COLUMN IF NOT EXISTS recurrence_end_date DATE,
  ADD COLUMN IF NOT EXISTS recurrence_count INTEGER$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Index for recurring events
DO $guard$
DECLARE
  v_step INT := 195;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_calendar_events_is_recurring ON public.calendar_events(is_recurring)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_calendar_events_is_recurring ON public.calendar_events(is_recurring)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Add comment
DO $guard$
DECLARE
  v_step INT := 196;
  v_snip TEXT := 'COMMENT ON COLUMN public.calendar_events.is_recurring IS ''Whether this event recurs''';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.calendar_events.is_recurring IS 'Whether this event recurs'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 197;
  v_snip TEXT := 'COMMENT ON COLUMN public.calendar_events.recurrence_rule IS ''Recurrence pattern: daily, weekly, monthly, yearly''';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.calendar_events.recurrence_rule IS 'Recurrence pattern: daily, weekly, monthly, yearly'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 198;
  v_snip TEXT := 'COMMENT ON COLUMN public.calendar_events.recurrence_end_date IS ''When recurrence should end (optional)''';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.calendar_events.recurrence_end_date IS 'When recurrence should end (optional)'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 199;
  v_snip TEXT := 'COMMENT ON COLUMN public.calendar_events.recurrence_count IS ''Maximum number of occurrences (optional)''';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.calendar_events.recurrence_count IS 'Maximum number of occurrences (optional)'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ================================================================
-- SOURCE: supabase/migrations/019_inbox.sql
-- ================================================================
-- ============================================================================
-- Inbox Migration
-- Adds table for Inbox (quick notes, tasks, reminders)
-- ============================================================================

-- ============================================================================
-- TABLE: inbox
-- ============================================================================
DO $guard$
DECLARE
  v_step INT := 200;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS public.inbox ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), user_id UUID NOT NULL REFERENC';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS public.inbox (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  completed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Indexes
DO $guard$
DECLARE
  v_step INT := 201;
  v_snip TEXT := 'DROP INDEX IF EXISTS idx_inbox_user_id';
BEGIN
  EXECUTE $AETHER$DROP INDEX IF EXISTS idx_inbox_user_id$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 202;
  v_snip TEXT := 'CREATE INDEX idx_inbox_user_id ON public.inbox(user_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX idx_inbox_user_id ON public.inbox(user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 203;
  v_snip TEXT := 'DROP INDEX IF EXISTS idx_inbox_completed';
BEGIN
  EXECUTE $AETHER$DROP INDEX IF EXISTS idx_inbox_completed$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 204;
  v_snip TEXT := 'CREATE INDEX idx_inbox_completed ON public.inbox(completed)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX idx_inbox_completed ON public.inbox(completed)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 205;
  v_snip TEXT := 'DROP INDEX IF EXISTS idx_inbox_created_at';
BEGIN
  EXECUTE $AETHER$DROP INDEX IF EXISTS idx_inbox_created_at$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 206;
  v_snip TEXT := 'CREATE INDEX idx_inbox_created_at ON public.inbox(created_at DESC)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX idx_inbox_created_at ON public.inbox(created_at DESC)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Enable RLS
DO $guard$
DECLARE
  v_step INT := 207;
  v_snip TEXT := 'ALTER TABLE public.inbox ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.inbox ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- RLS Policies
DO $guard$
DECLARE
  v_step INT := 208;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can view own inbox" ON public.inbox';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can view own inbox" ON public.inbox$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 209;
  v_snip TEXT := 'CREATE POLICY "Users can view own inbox" ON public.inbox FOR SELECT USING (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can view own inbox" ON public.inbox FOR SELECT
  USING (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 210;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can insert own inbox" ON public.inbox';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can insert own inbox" ON public.inbox$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 211;
  v_snip TEXT := 'CREATE POLICY "Users can insert own inbox" ON public.inbox FOR INSERT WITH CHECK (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can insert own inbox" ON public.inbox FOR INSERT
  WITH CHECK (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 212;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can update own inbox" ON public.inbox';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can update own inbox" ON public.inbox$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 213;
  v_snip TEXT := 'CREATE POLICY "Users can update own inbox" ON public.inbox FOR UPDATE USING (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can update own inbox" ON public.inbox FOR UPDATE
  USING (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 214;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can delete own inbox" ON public.inbox';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can delete own inbox" ON public.inbox$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 215;
  v_snip TEXT := 'CREATE POLICY "Users can delete own inbox" ON public.inbox FOR DELETE USING (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can delete own inbox" ON public.inbox FOR DELETE
  USING (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Trigger for updated_at
DO $guard$
DECLARE
  v_step INT := 216;
  v_snip TEXT := 'DROP TRIGGER IF EXISTS update_inbox_updated_at ON public.inbox';
BEGIN
  EXECUTE $AETHER$DROP TRIGGER IF EXISTS update_inbox_updated_at ON public.inbox$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 217;
  v_snip TEXT := 'CREATE TRIGGER update_inbox_updated_at BEFORE UPDATE ON public.inbox FOR EACH ROW EXECUTE FUNCTION update_updated_at_col';
BEGIN
  EXECUTE $AETHER$CREATE TRIGGER update_inbox_updated_at BEFORE UPDATE ON public.inbox
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ============================================================================
-- COMPLETION MESSAGE
-- ============================================================================

DO $guard$
DECLARE
  v_step INT := 218;
  v_snip TEXT := 'DO $$ BEGIN RAISE NOTICE '' ============================================================================ ✅ Inbox Migratio';
BEGIN
  EXECUTE $AETHER$DO $$
BEGIN
  RAISE NOTICE '
  ============================================================================
  ✅ Inbox Migration Complete!
  ============================================================================
  
  New Table Created:
  - inbox (quick notes, tasks, reminders)
  
  Security:
  - Row Level Security (RLS) enabled
  - Policies configured for user data isolation
  
  ============================================================================
  ';
END $$$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ================================================================
-- SOURCE: supabase/migrations/022_create_artisan_queue_no_fk.sql
-- ================================================================
-- ============================================================================
-- Create Artisan Queue Table (without decks FK)
-- This creates the artisan_queue table without the foreign key to decks
-- since the decks table doesn't exist yet
-- ============================================================================

-- Create the enum if it doesn't exist
DO $guard$
DECLARE
  v_step INT := 219;
  v_snip TEXT := 'DO $$ BEGIN CREATE TYPE artisan_status AS ENUM (''pending'', ''processing'', ''completed'', ''failed''); EXCEPTION WHEN duplicat';
BEGIN
  EXECUTE $AETHER$DO $$ BEGIN
  CREATE TYPE artisan_status AS ENUM ('pending', 'processing', 'completed', 'failed');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Create the artisan_queue table
DO $guard$
DECLARE
  v_step INT := 220;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS public.artisan_queue ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), user_id UUID REFERENCE';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS public.artisan_queue (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  file_name TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  file_size_bytes BIGINT NOT NULL,
  status artisan_status DEFAULT 'pending',
  result_deck_id UUID,
  admin_notes TEXT,
  card_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Create indexes if they don't exist
DO $guard$
DECLARE
  v_step INT := 221;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_artisan_queue_status ON public.artisan_queue(status)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_artisan_queue_status ON public.artisan_queue(status)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 222;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_artisan_queue_user ON public.artisan_queue(user_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_artisan_queue_user ON public.artisan_queue(user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Create trigger for updated_at
DO $guard$
DECLARE
  v_step INT := 223;
  v_snip TEXT := 'DROP TRIGGER IF EXISTS update_artisan_queue_updated_at ON public.artisan_queue';
BEGIN
  EXECUTE $AETHER$DROP TRIGGER IF EXISTS update_artisan_queue_updated_at ON public.artisan_queue$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 224;
  v_snip TEXT := 'DROP TRIGGER IF EXISTS update_artisan_queue_updated_at ON public.artisan_queue';
BEGIN
  EXECUTE $AETHER$DROP TRIGGER IF EXISTS update_artisan_queue_updated_at ON public.artisan_queue$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 225;
  v_snip TEXT := 'CREATE TRIGGER update_artisan_queue_updated_at BEFORE UPDATE ON public.artisan_queue FOR EACH ROW EXECUTE FUNCTION updat';
BEGIN
  EXECUTE $AETHER$CREATE TRIGGER update_artisan_queue_updated_at BEFORE UPDATE ON public.artisan_queue
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Enable RLS
DO $guard$
DECLARE
  v_step INT := 226;
  v_snip TEXT := 'ALTER TABLE public.artisan_queue ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.artisan_queue ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Drop existing policies if they exist
DO $guard$
DECLARE
  v_step INT := 227;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can view own artisan_queue" ON public.artisan_queue';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can view own artisan_queue" ON public.artisan_queue$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 228;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can insert own artisan_queue" ON public.artisan_queue';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can insert own artisan_queue" ON public.artisan_queue$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 229;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can update own artisan_queue" ON public.artisan_queue';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can update own artisan_queue" ON public.artisan_queue$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 230;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can delete own artisan_queue" ON public.artisan_queue';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can delete own artisan_queue" ON public.artisan_queue$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Create RLS policies
DO $guard$
DECLARE
  v_step INT := 231;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can view own artisan_queue" ON public.artisan_queue';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can view own artisan_queue" ON public.artisan_queue$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 232;
  v_snip TEXT := 'CREATE POLICY "Users can view own artisan_queue" ON public.artisan_queue FOR SELECT USING (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can view own artisan_queue" ON public.artisan_queue FOR SELECT
  USING (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 233;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can insert own artisan_queue" ON public.artisan_queue';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can insert own artisan_queue" ON public.artisan_queue$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 234;
  v_snip TEXT := 'CREATE POLICY "Users can insert own artisan_queue" ON public.artisan_queue FOR INSERT WITH CHECK (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can insert own artisan_queue" ON public.artisan_queue FOR INSERT
  WITH CHECK (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 235;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can update own artisan_queue" ON public.artisan_queue';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can update own artisan_queue" ON public.artisan_queue$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 236;
  v_snip TEXT := 'CREATE POLICY "Users can update own artisan_queue" ON public.artisan_queue FOR UPDATE USING (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can update own artisan_queue" ON public.artisan_queue FOR UPDATE
  USING (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 237;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can delete own artisan_queue" ON public.artisan_queue';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can delete own artisan_queue" ON public.artisan_queue$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 238;
  v_snip TEXT := 'CREATE POLICY "Users can delete own artisan_queue" ON public.artisan_queue FOR DELETE USING (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can delete own artisan_queue" ON public.artisan_queue FOR DELETE
  USING (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ============================================================================
-- Note: Once the decks table is created, you can add the FK constraint with:
-- ALTER TABLE public.artisan_queue 
-- ADD CONSTRAINT artisan_queue_result_deck_id_fkey 
-- FOREIGN KEY (result_deck_id) REFERENCES public.decks(id) ON DELETE SET NULL;
-- ============================================================================

-- ================================================================
-- SOURCE: supabase/migrations/023_subjects_mastery.sql
-- ================================================================
-- ============================================================================
-- Phase 3: Subject Pages & Mastery Tracking
-- This migration creates tables for subjects, chapters, topics, and mastery tracking
-- ============================================================================

-- Subjects table (vakken)
DO $guard$
DECLARE
  v_step INT := 239;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS public.subjects ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), user_id UUID REFERENCES pub';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS public.subjects (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  code TEXT, -- e.g., "WISKB", "NATU"
  color TEXT DEFAULT '#3b82f6',
  icon TEXT DEFAULT 'BookOpen',
  description TEXT,
  teacher TEXT,
  exam_relevance TEXT DEFAULT 'normal', -- normaal, hoog, laag
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Chapters table (chapters)
DO $guard$
DECLARE
  v_step INT := 240;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS public.subject_chapters ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), subject_id UUID REF';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS public.subject_chapters (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  subject_id UUID REFERENCES public.subjects(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  number INTEGER NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(subject_id, number)
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Topics table (topics)
DO $guard$
DECLARE
  v_step INT := 241;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS public.subject_topics ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), chapter_id UUID REFER';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS public.subject_topics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  chapter_id UUID REFERENCES public.subject_chapters(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  learning_goals TEXT[], -- Array of learning goals
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Mastery tracking table
DO $guard$
DECLARE
  v_step INT := 242;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS public.mastery_tracking ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), user_id UUID REFERE';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS public.mastery_tracking (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  topic_id UUID REFERENCES public.subject_topics(id) ON DELETE CASCADE NOT NULL,
  mastery_percentage INTEGER DEFAULT 0 CHECK (mastery_percentage >= 0 AND mastery_percentage <= 100),
  status TEXT DEFAULT 'new' CHECK (status IN ('new', 'learning', 'reviewing', 'mastered')),
  last_reviewed_at TIMESTAMPTZ,
  next_review_at TIMESTAMPTZ,
  total_reviews INTEGER DEFAULT 0,
  correct_reviews INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, topic_id)
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Test dates table
DO $guard$
DECLARE
  v_step INT := 243;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS public.subject_tests ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), subject_id UUID REFERE';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS public.subject_tests (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  subject_id UUID REFERENCES public.subjects(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  test_date DATE NOT NULL,
  chapters TEXT[], -- Array of chapter IDs covered
  weight_factor INTEGER DEFAULT 1, -- Weegfactor
  required_grade NUMERIC(3,1) DEFAULT 5.5,
  current_mastery INTEGER DEFAULT 0,
  risk_level TEXT DEFAULT 'low' CHECK (risk_level IN ('low', 'medium', 'high')),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Grades table
DO $guard$
DECLARE
  v_step INT := 244;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS public.subject_grades ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), subject_id UUID REFER';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS public.subject_grades (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  subject_id UUID REFERENCES public.subjects(id) ON DELETE CASCADE NOT NULL,
  test_id UUID REFERENCES public.subject_tests(id) ON DELETE SET NULL,
  grade NUMERIC(3,1) NOT NULL,
  test_date DATE NOT NULL,
  weight INTEGER DEFAULT 1,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Indexes
DO $guard$
DECLARE
  v_step INT := 245;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_subjects_user ON public.subjects(user_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_subjects_user ON public.subjects(user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 246;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_subject_chapters_subject ON public.subject_chapters(subject_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_subject_chapters_subject ON public.subject_chapters(subject_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 247;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_subject_topics_chapter ON public.subject_topics(chapter_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_subject_topics_chapter ON public.subject_topics(chapter_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 248;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_mastery_tracking_user ON public.mastery_tracking(user_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_mastery_tracking_user ON public.mastery_tracking(user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 249;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_mastery_tracking_topic ON public.mastery_tracking(topic_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_mastery_tracking_topic ON public.mastery_tracking(topic_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 250;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_subject_tests_subject ON public.subject_tests(subject_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_subject_tests_subject ON public.subject_tests(subject_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 251;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_subject_tests_date ON public.subject_tests(test_date)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_subject_tests_date ON public.subject_tests(test_date)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 252;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_subject_grades_subject ON public.subject_grades(subject_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_subject_grades_subject ON public.subject_grades(subject_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Triggers for updated_at (drop if exists first)
DO $guard$
DECLARE
  v_step INT := 253;
  v_snip TEXT := 'DROP TRIGGER IF EXISTS update_subjects_updated_at ON public.subjects';
BEGIN
  EXECUTE $AETHER$DROP TRIGGER IF EXISTS update_subjects_updated_at ON public.subjects$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 254;
  v_snip TEXT := 'DROP TRIGGER IF EXISTS update_subjects_updated_at ON public.subjects';
BEGIN
  EXECUTE $AETHER$DROP TRIGGER IF EXISTS update_subjects_updated_at ON public.subjects$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 255;
  v_snip TEXT := 'CREATE TRIGGER update_subjects_updated_at BEFORE UPDATE ON public.subjects FOR EACH ROW EXECUTE FUNCTION update_updated_';
BEGIN
  EXECUTE $AETHER$CREATE TRIGGER update_subjects_updated_at BEFORE UPDATE ON public.subjects
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 256;
  v_snip TEXT := 'DROP TRIGGER IF EXISTS update_subject_chapters_updated_at ON public.subject_chapters';
BEGIN
  EXECUTE $AETHER$DROP TRIGGER IF EXISTS update_subject_chapters_updated_at ON public.subject_chapters$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 257;
  v_snip TEXT := 'DROP TRIGGER IF EXISTS update_subject_chapters_updated_at ON public.subject_chapters';
BEGIN
  EXECUTE $AETHER$DROP TRIGGER IF EXISTS update_subject_chapters_updated_at ON public.subject_chapters$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 258;
  v_snip TEXT := 'CREATE TRIGGER update_subject_chapters_updated_at BEFORE UPDATE ON public.subject_chapters FOR EACH ROW EXECUTE FUNCTION';
BEGIN
  EXECUTE $AETHER$CREATE TRIGGER update_subject_chapters_updated_at BEFORE UPDATE ON public.subject_chapters
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 259;
  v_snip TEXT := 'DROP TRIGGER IF EXISTS update_subject_topics_updated_at ON public.subject_topics';
BEGIN
  EXECUTE $AETHER$DROP TRIGGER IF EXISTS update_subject_topics_updated_at ON public.subject_topics$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 260;
  v_snip TEXT := 'DROP TRIGGER IF EXISTS update_subject_topics_updated_at ON public.subject_topics';
BEGIN
  EXECUTE $AETHER$DROP TRIGGER IF EXISTS update_subject_topics_updated_at ON public.subject_topics$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 261;
  v_snip TEXT := 'CREATE TRIGGER update_subject_topics_updated_at BEFORE UPDATE ON public.subject_topics FOR EACH ROW EXECUTE FUNCTION upd';
BEGIN
  EXECUTE $AETHER$CREATE TRIGGER update_subject_topics_updated_at BEFORE UPDATE ON public.subject_topics
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 262;
  v_snip TEXT := 'DROP TRIGGER IF EXISTS update_mastery_tracking_updated_at ON public.mastery_tracking';
BEGIN
  EXECUTE $AETHER$DROP TRIGGER IF EXISTS update_mastery_tracking_updated_at ON public.mastery_tracking$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 263;
  v_snip TEXT := 'DROP TRIGGER IF EXISTS update_mastery_tracking_updated_at ON public.mastery_tracking';
BEGIN
  EXECUTE $AETHER$DROP TRIGGER IF EXISTS update_mastery_tracking_updated_at ON public.mastery_tracking$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 264;
  v_snip TEXT := 'CREATE TRIGGER update_mastery_tracking_updated_at BEFORE UPDATE ON public.mastery_tracking FOR EACH ROW EXECUTE FUNCTION';
BEGIN
  EXECUTE $AETHER$CREATE TRIGGER update_mastery_tracking_updated_at BEFORE UPDATE ON public.mastery_tracking
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 265;
  v_snip TEXT := 'DROP TRIGGER IF EXISTS update_subject_tests_updated_at ON public.subject_tests';
BEGIN
  EXECUTE $AETHER$DROP TRIGGER IF EXISTS update_subject_tests_updated_at ON public.subject_tests$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 266;
  v_snip TEXT := 'DROP TRIGGER IF EXISTS update_subject_tests_updated_at ON public.subject_tests';
BEGIN
  EXECUTE $AETHER$DROP TRIGGER IF EXISTS update_subject_tests_updated_at ON public.subject_tests$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 267;
  v_snip TEXT := 'CREATE TRIGGER update_subject_tests_updated_at BEFORE UPDATE ON public.subject_tests FOR EACH ROW EXECUTE FUNCTION updat';
BEGIN
  EXECUTE $AETHER$CREATE TRIGGER update_subject_tests_updated_at BEFORE UPDATE ON public.subject_tests
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- RLS Policies
DO $guard$
DECLARE
  v_step INT := 268;
  v_snip TEXT := 'ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 269;
  v_snip TEXT := 'ALTER TABLE public.subject_chapters ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.subject_chapters ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 270;
  v_snip TEXT := 'ALTER TABLE public.subject_topics ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.subject_topics ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 271;
  v_snip TEXT := 'ALTER TABLE public.mastery_tracking ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.mastery_tracking ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 272;
  v_snip TEXT := 'ALTER TABLE public.subject_tests ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.subject_tests ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 273;
  v_snip TEXT := 'ALTER TABLE public.subject_grades ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.subject_grades ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Subjects policies
DO $guard$
DECLARE
  v_step INT := 274;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can view own subjects" ON public.subjects';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can view own subjects" ON public.subjects$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 275;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can insert own subjects" ON public.subjects';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can insert own subjects" ON public.subjects$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 276;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can update own subjects" ON public.subjects';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can update own subjects" ON public.subjects$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 277;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can delete own subjects" ON public.subjects';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can delete own subjects" ON public.subjects$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 278;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can view own subjects" ON public.subjects';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can view own subjects" ON public.subjects$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 279;
  v_snip TEXT := 'CREATE POLICY "Users can view own subjects" ON public.subjects FOR SELECT USING (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can view own subjects" ON public.subjects FOR SELECT
  USING (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 280;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can insert own subjects" ON public.subjects';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can insert own subjects" ON public.subjects$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 281;
  v_snip TEXT := 'CREATE POLICY "Users can insert own subjects" ON public.subjects FOR INSERT WITH CHECK (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can insert own subjects" ON public.subjects FOR INSERT
  WITH CHECK (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 282;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can update own subjects" ON public.subjects';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can update own subjects" ON public.subjects$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 283;
  v_snip TEXT := 'CREATE POLICY "Users can update own subjects" ON public.subjects FOR UPDATE USING (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can update own subjects" ON public.subjects FOR UPDATE
  USING (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 284;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can delete own subjects" ON public.subjects';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can delete own subjects" ON public.subjects$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 285;
  v_snip TEXT := 'CREATE POLICY "Users can delete own subjects" ON public.subjects FOR DELETE USING (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can delete own subjects" ON public.subjects FOR DELETE
  USING (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Chapters policies (through subject ownership)
DO $guard$
DECLARE
  v_step INT := 286;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can view chapters of own subjects" ON public.subject_chapters';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can view chapters of own subjects" ON public.subject_chapters$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 287;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can insert chapters for own subjects" ON public.subject_chapters';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can insert chapters for own subjects" ON public.subject_chapters$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 288;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can update chapters of own subjects" ON public.subject_chapters';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can update chapters of own subjects" ON public.subject_chapters$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 289;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can delete chapters of own subjects" ON public.subject_chapters';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can delete chapters of own subjects" ON public.subject_chapters$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 290;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can view chapters of own subjects" ON public.subject_chapters';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can view chapters of own subjects" ON public.subject_chapters$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 291;
  v_snip TEXT := 'CREATE POLICY "Users can view chapters of own subjects" ON public.subject_chapters FOR SELECT USING ( EXISTS ( SELECT 1 ';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can view chapters of own subjects" ON public.subject_chapters FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.subjects 
      WHERE subjects.id = subject_chapters.subject_id 
      AND subjects.user_id = auth.uid()
    )
  )$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 292;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can insert chapters for own subjects" ON public.subject_chapters';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can insert chapters for own subjects" ON public.subject_chapters$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 293;
  v_snip TEXT := 'CREATE POLICY "Users can insert chapters for own subjects" ON public.subject_chapters FOR INSERT WITH CHECK ( EXISTS ( S';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can insert chapters for own subjects" ON public.subject_chapters FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.subjects 
      WHERE subjects.id = subject_chapters.subject_id 
      AND subjects.user_id = auth.uid()
    )
  )$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 294;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can update chapters of own subjects" ON public.subject_chapters';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can update chapters of own subjects" ON public.subject_chapters$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 295;
  v_snip TEXT := 'CREATE POLICY "Users can update chapters of own subjects" ON public.subject_chapters FOR UPDATE USING ( EXISTS ( SELECT ';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can update chapters of own subjects" ON public.subject_chapters FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.subjects 
      WHERE subjects.id = subject_chapters.subject_id 
      AND subjects.user_id = auth.uid()
    )
  )$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 296;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can delete chapters of own subjects" ON public.subject_chapters';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can delete chapters of own subjects" ON public.subject_chapters$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 297;
  v_snip TEXT := 'CREATE POLICY "Users can delete chapters of own subjects" ON public.subject_chapters FOR DELETE USING ( EXISTS ( SELECT ';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can delete chapters of own subjects" ON public.subject_chapters FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.subjects 
      WHERE subjects.id = subject_chapters.subject_id 
      AND subjects.user_id = auth.uid()
    )
  )$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Topics policies (through chapter ownership)
DO $guard$
DECLARE
  v_step INT := 298;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can view topics of own chapters" ON public.subject_topics';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can view topics of own chapters" ON public.subject_topics$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 299;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can insert topics for own chapters" ON public.subject_topics';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can insert topics for own chapters" ON public.subject_topics$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 300;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can update topics of own chapters" ON public.subject_topics';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can update topics of own chapters" ON public.subject_topics$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 301;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can delete topics of own chapters" ON public.subject_topics';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can delete topics of own chapters" ON public.subject_topics$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 302;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can view topics of own chapters" ON public.subject_topics';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can view topics of own chapters" ON public.subject_topics$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 303;
  v_snip TEXT := 'CREATE POLICY "Users can view topics of own chapters" ON public.subject_topics FOR SELECT USING ( EXISTS ( SELECT 1 FROM';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can view topics of own chapters" ON public.subject_topics FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.subject_chapters sc
      JOIN public.subjects s ON s.id = sc.subject_id
      WHERE sc.id = subject_topics.chapter_id 
      AND s.user_id = auth.uid()
    )
  )$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 304;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can insert topics for own chapters" ON public.subject_topics';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can insert topics for own chapters" ON public.subject_topics$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 305;
  v_snip TEXT := 'CREATE POLICY "Users can insert topics for own chapters" ON public.subject_topics FOR INSERT WITH CHECK ( EXISTS ( SELEC';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can insert topics for own chapters" ON public.subject_topics FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.subject_chapters sc
      JOIN public.subjects s ON s.id = sc.subject_id
      WHERE sc.id = subject_topics.chapter_id 
      AND s.user_id = auth.uid()
    )
  )$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 306;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can update topics of own chapters" ON public.subject_topics';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can update topics of own chapters" ON public.subject_topics$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 307;
  v_snip TEXT := 'CREATE POLICY "Users can update topics of own chapters" ON public.subject_topics FOR UPDATE USING ( EXISTS ( SELECT 1 FR';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can update topics of own chapters" ON public.subject_topics FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.subject_chapters sc
      JOIN public.subjects s ON s.id = sc.subject_id
      WHERE sc.id = subject_topics.chapter_id 
      AND s.user_id = auth.uid()
    )
  )$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 308;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can delete topics of own chapters" ON public.subject_topics';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can delete topics of own chapters" ON public.subject_topics$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 309;
  v_snip TEXT := 'CREATE POLICY "Users can delete topics of own chapters" ON public.subject_topics FOR DELETE USING ( EXISTS ( SELECT 1 FR';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can delete topics of own chapters" ON public.subject_topics FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.subject_chapters sc
      JOIN public.subjects s ON s.id = sc.subject_id
      WHERE sc.id = subject_topics.chapter_id 
      AND s.user_id = auth.uid()
    )
  )$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Mastery tracking policies
DO $guard$
DECLARE
  v_step INT := 310;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can view own mastery tracking" ON public.mastery_tracking';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can view own mastery tracking" ON public.mastery_tracking$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 311;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can insert own mastery tracking" ON public.mastery_tracking';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can insert own mastery tracking" ON public.mastery_tracking$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 312;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can update own mastery tracking" ON public.mastery_tracking';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can update own mastery tracking" ON public.mastery_tracking$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 313;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can delete own mastery tracking" ON public.mastery_tracking';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can delete own mastery tracking" ON public.mastery_tracking$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 314;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can view own mastery tracking" ON public.mastery_tracking';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can view own mastery tracking" ON public.mastery_tracking$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 315;
  v_snip TEXT := 'CREATE POLICY "Users can view own mastery tracking" ON public.mastery_tracking FOR SELECT USING (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can view own mastery tracking" ON public.mastery_tracking FOR SELECT
  USING (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 316;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can insert own mastery tracking" ON public.mastery_tracking';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can insert own mastery tracking" ON public.mastery_tracking$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 317;
  v_snip TEXT := 'CREATE POLICY "Users can insert own mastery tracking" ON public.mastery_tracking FOR INSERT WITH CHECK (auth.uid() = use';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can insert own mastery tracking" ON public.mastery_tracking FOR INSERT
  WITH CHECK (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 318;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can update own mastery tracking" ON public.mastery_tracking';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can update own mastery tracking" ON public.mastery_tracking$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 319;
  v_snip TEXT := 'CREATE POLICY "Users can update own mastery tracking" ON public.mastery_tracking FOR UPDATE USING (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can update own mastery tracking" ON public.mastery_tracking FOR UPDATE
  USING (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 320;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can delete own mastery tracking" ON public.mastery_tracking';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can delete own mastery tracking" ON public.mastery_tracking$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 321;
  v_snip TEXT := 'CREATE POLICY "Users can delete own mastery tracking" ON public.mastery_tracking FOR DELETE USING (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can delete own mastery tracking" ON public.mastery_tracking FOR DELETE
  USING (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Tests policies (through subject ownership)
DO $guard$
DECLARE
  v_step INT := 322;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can view tests of own subjects" ON public.subject_tests';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can view tests of own subjects" ON public.subject_tests$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 323;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can insert tests for own subjects" ON public.subject_tests';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can insert tests for own subjects" ON public.subject_tests$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 324;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can update tests of own subjects" ON public.subject_tests';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can update tests of own subjects" ON public.subject_tests$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 325;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can delete tests of own subjects" ON public.subject_tests';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can delete tests of own subjects" ON public.subject_tests$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 326;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can view tests of own subjects" ON public.subject_tests';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can view tests of own subjects" ON public.subject_tests$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 327;
  v_snip TEXT := 'CREATE POLICY "Users can view tests of own subjects" ON public.subject_tests FOR SELECT USING ( EXISTS ( SELECT 1 FROM p';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can view tests of own subjects" ON public.subject_tests FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.subjects 
      WHERE subjects.id = subject_tests.subject_id 
      AND subjects.user_id = auth.uid()
    )
  )$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 328;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can insert tests for own subjects" ON public.subject_tests';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can insert tests for own subjects" ON public.subject_tests$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 329;
  v_snip TEXT := 'CREATE POLICY "Users can insert tests for own subjects" ON public.subject_tests FOR INSERT WITH CHECK ( EXISTS ( SELECT ';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can insert tests for own subjects" ON public.subject_tests FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.subjects 
      WHERE subjects.id = subject_tests.subject_id 
      AND subjects.user_id = auth.uid()
    )
  )$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 330;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can update tests of own subjects" ON public.subject_tests';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can update tests of own subjects" ON public.subject_tests$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 331;
  v_snip TEXT := 'CREATE POLICY "Users can update tests of own subjects" ON public.subject_tests FOR UPDATE USING ( EXISTS ( SELECT 1 FROM';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can update tests of own subjects" ON public.subject_tests FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.subjects 
      WHERE subjects.id = subject_tests.subject_id 
      AND subjects.user_id = auth.uid()
    )
  )$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 332;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can delete tests of own subjects" ON public.subject_tests';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can delete tests of own subjects" ON public.subject_tests$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 333;
  v_snip TEXT := 'CREATE POLICY "Users can delete tests of own subjects" ON public.subject_tests FOR DELETE USING ( EXISTS ( SELECT 1 FROM';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can delete tests of own subjects" ON public.subject_tests FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.subjects 
      WHERE subjects.id = subject_tests.subject_id 
      AND subjects.user_id = auth.uid()
    )
  )$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Grades policies (through subject ownership)
DO $guard$
DECLARE
  v_step INT := 334;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can view grades of own subjects" ON public.subject_grades';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can view grades of own subjects" ON public.subject_grades$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 335;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can insert grades for own subjects" ON public.subject_grades';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can insert grades for own subjects" ON public.subject_grades$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 336;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can update grades of own subjects" ON public.subject_grades';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can update grades of own subjects" ON public.subject_grades$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 337;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can delete grades of own subjects" ON public.subject_grades';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can delete grades of own subjects" ON public.subject_grades$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 338;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can view grades of own subjects" ON public.subject_grades';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can view grades of own subjects" ON public.subject_grades$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 339;
  v_snip TEXT := 'CREATE POLICY "Users can view grades of own subjects" ON public.subject_grades FOR SELECT USING ( EXISTS ( SELECT 1 FROM';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can view grades of own subjects" ON public.subject_grades FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.subjects 
      WHERE subjects.id = subject_grades.subject_id 
      AND subjects.user_id = auth.uid()
    )
  )$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 340;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can insert grades for own subjects" ON public.subject_grades';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can insert grades for own subjects" ON public.subject_grades$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 341;
  v_snip TEXT := 'CREATE POLICY "Users can insert grades for own subjects" ON public.subject_grades FOR INSERT WITH CHECK ( EXISTS ( SELEC';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can insert grades for own subjects" ON public.subject_grades FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.subjects 
      WHERE subjects.id = subject_grades.subject_id 
      AND subjects.user_id = auth.uid()
    )
  )$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 342;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can update grades of own subjects" ON public.subject_grades';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can update grades of own subjects" ON public.subject_grades$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 343;
  v_snip TEXT := 'CREATE POLICY "Users can update grades of own subjects" ON public.subject_grades FOR UPDATE USING ( EXISTS ( SELECT 1 FR';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can update grades of own subjects" ON public.subject_grades FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.subjects 
      WHERE subjects.id = subject_grades.subject_id 
      AND subjects.user_id = auth.uid()
    )
  )$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 344;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can delete grades of own subjects" ON public.subject_grades';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can delete grades of own subjects" ON public.subject_grades$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 345;
  v_snip TEXT := 'CREATE POLICY "Users can delete grades of own subjects" ON public.subject_grades FOR DELETE USING ( EXISTS ( SELECT 1 FR';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can delete grades of own subjects" ON public.subject_grades FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.subjects 
      WHERE subjects.id = subject_grades.subject_id 
      AND subjects.user_id = auth.uid()
    )
  )$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ================================================================
-- SOURCE: supabase/migrations/025_add_subject_id_to_study_sets.sql
-- ================================================================
-- Add subject_id field to study_sets to integrate Leersets with Vakken
-- This allows study sets to be linked to specific subjects for better organization

-- Check if column already exists before adding
DO $guard$
DECLARE
  v_step INT := 346;
  v_snip TEXT := 'DO $$ BEGIN IF NOT EXISTS ( SELECT 1 FROM information_schema.columns WHERE table_name = ''study_sets'' AND column_name = ''';
BEGIN
  EXECUTE $AETHER$DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'study_sets' 
        AND column_name = 'subject_id'
    ) THEN
        ALTER TABLE study_sets 
        ADD COLUMN subject_id UUID REFERENCES subjects(id) ON DELETE SET NULL;
        
        -- Add index for faster queries
        DROP INDEX IF EXISTS idx_study_sets_subject_id;
        CREATE INDEX idx_study_sets_subject_id ON study_sets(subject_id);
        
        -- Add comment
        COMMENT ON COLUMN study_sets.subject_id IS 'Optional link to a subject for organizing leersets within the vakken structure';
    END IF;
END $$$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ================================================================
-- SOURCE: supabase/migrations/026_curriculum_content_items.sql
-- ================================================================
-- Links Supabase learning content to the existing digital subject/chapter/paragraph hierarchy.
DO $guard$
DECLARE
  v_step INT := 347;
  v_snip TEXT := 'create table if not exists public.curriculum_content_items ( id uuid primary key default gen_random_uuid(), subject_id u';
BEGIN
  EXECUTE $AETHER$create table if not exists public.curriculum_content_items (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete cascade,
  chapter_id uuid null,
  paragraph_id uuid null,
  item_type text not null check (item_type in ('study_set', 'json_lesson')),
  item_id text not null,
  title text not null,
  description text null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (item_type, item_id)
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 348;
  v_snip TEXT := 'create index if not exists curriculum_content_items_location_idx on public.curriculum_content_items(subject_id, chapter_';
BEGIN
  EXECUTE $AETHER$create index if not exists curriculum_content_items_location_idx
  on public.curriculum_content_items(subject_id, chapter_id, paragraph_id, sort_order)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 349;
  v_snip TEXT := 'alter table public.curriculum_content_items enable row level security';
BEGIN
  EXECUTE $AETHER$alter table public.curriculum_content_items enable row level security$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 350;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Public can read curriculum content items" ON public.curriculum_content_items';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Public can read curriculum content items" ON public.curriculum_content_items$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 351;
  v_snip TEXT := 'CREATE POLICY "Public can read curriculum content items" ON public.curriculum_content_items for select using (true)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Public can read curriculum content items" ON public.curriculum_content_items for select using (true)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ================================================================
-- SOURCE: supabase/migrations/027_global_catalog_seed_and_observability.sql (extract only)
-- Achievement definitions are global. public.achievements remains a record of
-- achievements unlocked by an individual user and is intentionally not seeded.
DO $guard$
DECLARE
  v_step INT := 352;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS public.achievement_definitions ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), code TEXT NO';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS public.achievement_definitions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  icon TEXT NOT NULL,
  requirement TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 353;
  v_snip TEXT := 'ALTER TABLE public.achievement_definitions ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.achievement_definitions ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 354;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Anyone can read achievement definitions" ON public.achievement_definitions';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Anyone can read achievement definitions" ON public.achievement_definitions$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 355;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Anyone can read achievement definitions" ON public.achievement_definitions';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Anyone can read achievement definitions" ON public.achievement_definitions$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 356;
  v_snip TEXT := 'CREATE POLICY "Anyone can read achievement definitions" ON public.achievement_definitions FOR SELECT USING (TRUE)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Anyone can read achievement definitions" ON public.achievement_definitions
  FOR SELECT USING (TRUE)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Client-side and server-side exception records. The public insert policy only
-- accepts anonymous telemetry; querying it is restricted to the service role.
DO $guard$
DECLARE
  v_step INT := 357;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS public.error_logs ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), fingerprint TEXT, message';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS public.error_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  fingerprint TEXT,
  message TEXT NOT NULL,
  stack TEXT,
  route TEXT,
  context JSONB NOT NULL DEFAULT '{}'::jsonb,
  user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 358;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS error_logs_created_at_idx ON public.error_logs(created_at DESC)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS error_logs_created_at_idx ON public.error_logs(created_at DESC)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 359;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS error_logs_fingerprint_idx ON public.error_logs(fingerprint)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS error_logs_fingerprint_idx ON public.error_logs(fingerprint)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 360;
  v_snip TEXT := 'ALTER TABLE public.error_logs ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.error_logs ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- SOURCE: supabase/migrations/028_content_buttons.sql
-- ================================================================
-- ============================================================================
-- Button/Shortcut Links Table
-- This table stores button/shortcut configurations for navigation
-- ============================================================================

DO $guard$
DECLARE
  v_step INT := 361;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS public.content_buttons ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), created_by UUID REFE';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS public.content_buttons (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_by UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  target_type TEXT NOT NULL CHECK (target_type IN ('leerset_page', 'study_set', 'note', 'custom_url')),
  target_id TEXT NOT NULL,
  target_path TEXT NOT NULL,
  button_text TEXT NOT NULL,
  button_icon TEXT,
  placement TEXT NOT NULL CHECK (placement IN ('root', 'subject', 'chapter', 'topic')),
  placement_id UUID,
  button_style TEXT DEFAULT 'primary' CHECK (button_style IN ('primary', 'secondary', 'outline')),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Indexes
DO $guard$
DECLARE
  v_step INT := 362;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_content_buttons_placement ON public.content_buttons(placement, placement_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_content_buttons_placement ON public.content_buttons(placement, placement_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 363;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_content_buttons_target ON public.content_buttons(target_type, target_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_content_buttons_target ON public.content_buttons(target_type, target_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 364;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_content_buttons_created_by ON public.content_buttons(created_by)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_content_buttons_created_by ON public.content_buttons(created_by)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 365;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_content_buttons_active ON public.content_buttons(is_active) WHERE is_active = TRUE';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_content_buttons_active ON public.content_buttons(is_active) WHERE is_active = TRUE$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Foreign key for placement_id (can reference subjects, chapters, or topics)
DO $guard$
DECLARE
  v_step INT := 366;
  v_snip TEXT := 'ALTER TABLE public.content_buttons ADD CONSTRAINT fk_content_buttons_placement_subject FOREIGN KEY (placement_id) REFERE';
BEGIN
  EXECUTE $AETHER$DO $c$
BEGIN
  ALTER TABLE public.content_buttons DROP CONSTRAINT IF EXISTS fk_content_buttons_placement_subject;
  ALTER TABLE public.content_buttons
  ADD CONSTRAINT fk_content_buttons_placement_subject
    FOREIGN KEY (placement_id) REFERENCES public.subjects(id) ON DELETE CASCADE;
END $c$$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Enable RLS
DO $guard$
DECLARE
  v_step INT := 367;
  v_snip TEXT := 'ALTER TABLE public.content_buttons ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.content_buttons ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- RLS Policies
DO $guard$
DECLARE
  v_step INT := 368;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can view own buttons" ON public.content_buttons';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can view own buttons" ON public.content_buttons$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 369;
  v_snip TEXT := 'CREATE POLICY "Users can view own buttons" ON public.content_buttons FOR SELECT USING (auth.uid() = created_by)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can view own buttons" ON public.content_buttons FOR SELECT
  USING (auth.uid() = created_by)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 370;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can insert own buttons" ON public.content_buttons';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can insert own buttons" ON public.content_buttons$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 371;
  v_snip TEXT := 'CREATE POLICY "Users can insert own buttons" ON public.content_buttons FOR INSERT WITH CHECK (auth.uid() = created_by)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can insert own buttons" ON public.content_buttons FOR INSERT
  WITH CHECK (auth.uid() = created_by)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 372;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can update own buttons" ON public.content_buttons';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can update own buttons" ON public.content_buttons$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 373;
  v_snip TEXT := 'CREATE POLICY "Users can update own buttons" ON public.content_buttons FOR UPDATE USING (auth.uid() = created_by)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can update own buttons" ON public.content_buttons FOR UPDATE
  USING (auth.uid() = created_by)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 374;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can delete own buttons" ON public.content_buttons';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can delete own buttons" ON public.content_buttons$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 375;
  v_snip TEXT := 'CREATE POLICY "Users can delete own buttons" ON public.content_buttons FOR DELETE USING (auth.uid() = created_by)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can delete own buttons" ON public.content_buttons FOR DELETE
  USING (auth.uid() = created_by)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Trigger for updated_at
DO $guard$
DECLARE
  v_step INT := 376;
  v_snip TEXT := 'DROP TRIGGER IF EXISTS update_content_buttons_updated_at ON public.content_buttons';
BEGIN
  EXECUTE $AETHER$DROP TRIGGER IF EXISTS update_content_buttons_updated_at ON public.content_buttons$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 377;
  v_snip TEXT := 'DROP TRIGGER IF EXISTS update_content_buttons_updated_at ON public.content_buttons';
BEGIN
  EXECUTE $AETHER$DROP TRIGGER IF EXISTS update_content_buttons_updated_at ON public.content_buttons$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 378;
  v_snip TEXT := 'CREATE TRIGGER update_content_buttons_updated_at BEFORE UPDATE ON public.content_buttons FOR EACH ROW EXECUTE FUNCTION u';
BEGIN
  EXECUTE $AETHER$CREATE TRIGGER update_content_buttons_updated_at BEFORE UPDATE ON public.content_buttons
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ============================================================================
-- Completion Message
-- ============================================================================

DO $guard$
DECLARE
  v_step INT := 379;
  v_snip TEXT := 'DO $$ BEGIN RAISE NOTICE '' ============================================================================ ✅ Content Button';
BEGIN
  EXECUTE $AETHER$DO $$
BEGIN
  RAISE NOTICE '
  ============================================================================
  ✅ Content Buttons Table Created Successfully!
  ============================================================================
  
  Table: content_buttons
  - Stores button/shortcut configurations
  - Supports placement at root, subject, chapter, or topic level
  - Configurable button text, icon, and style
  - Created by admin users
  
  Next Steps:
  1. Create API endpoints for button CRUD operations
  2. Integrate button creation modal in leerset page admin
  3. Add button rendering components to subject/chapter/topic pages
  4. Create button management admin page
  
  ============================================================================
  ';
END $$$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;


-- ================================================================
-- SOURCE: supabase/migrations/029_secret_subject_access.sql
-- ================================================================
-- Table for tracking secret subject access requests
DO $guard$
DECLARE
  v_step INT := 380;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS secret_subject_access ( id UUID DEFAULT gen_random_uuid() PRIMARY KEY, user_id UUID NOT NULL ';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS secret_subject_access (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  secret_subject_id TEXT NOT NULL,
  access_code TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'approved', 'disapproved'
  requested_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  approved_at TIMESTAMP WITH TIME ZONE,
  disapproved_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Add index for faster lookups
DO $guard$
DECLARE
  v_step INT := 381;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_secret_subject_access_user_id ON secret_subject_access(user_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_secret_subject_access_user_id ON secret_subject_access(user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 382;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_secret_subject_access_secret_subject_id ON secret_subject_access(secret_subject_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_secret_subject_access_secret_subject_id ON secret_subject_access(secret_subject_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 383;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_secret_subject_access_status ON secret_subject_access(status)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_secret_subject_access_status ON secret_subject_access(status)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Add RLS policies
DO $guard$
DECLARE
  v_step INT := 384;
  v_snip TEXT := 'ALTER TABLE secret_subject_access ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE secret_subject_access ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Users can only see their own access requests
DO $guard$
DECLARE
  v_step INT := 385;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can view own secret subject access" ON secret_subject_access';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can view own secret subject access" ON secret_subject_access$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 386;
  v_snip TEXT := 'CREATE POLICY "Users can view own secret subject access" ON secret_subject_access FOR SELECT USING (auth.uid() = user_id';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can view own secret subject access" ON secret_subject_access FOR SELECT
  USING (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Only admins can update access status (you may need to create an admin role)
DO $guard$
DECLARE
  v_step INT := 387;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Admins can update secret subject access" ON secret_subject_access';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Admins can update secret subject access" ON secret_subject_access$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 388;
  v_snip TEXT := 'CREATE POLICY "Admins can update secret subject access" ON secret_subject_access FOR UPDATE USING (true)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Admins can update secret subject access" ON secret_subject_access FOR UPDATE
  USING (true)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

 -- TODO: Replace with actual admin check

-- Only admins can insert access requests (or allow users to request)
DO $guard$
DECLARE
  v_step INT := 389;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can create secret subject access requests" ON secret_subject_access';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can create secret subject access requests" ON secret_subject_access$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 390;
  v_snip TEXT := 'CREATE POLICY "Users can create secret subject access requests" ON secret_subject_access FOR INSERT WITH CHECK (auth.uid';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can create secret subject access requests" ON secret_subject_access FOR INSERT
  WITH CHECK (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Function to update updated_at timestamp
DO $guard$
DECLARE
  v_step INT := 391;
  v_snip TEXT := 'CREATE OR REPLACE FUNCTION update_updated_at_column() RETURNS TRIGGER AS $$ BEGIN NEW.updated_at = NOW(); RETURN NEW; EN';
BEGIN
  EXECUTE $AETHER$CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Trigger to automatically update updated_at
DO $guard$
DECLARE
  v_step INT := 392;
  v_snip TEXT := 'DROP TRIGGER IF EXISTS update_secret_subject_access_updated_at ON secret_subject_access';
BEGIN
  EXECUTE $AETHER$DROP TRIGGER IF EXISTS update_secret_subject_access_updated_at ON secret_subject_access$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 393;
  v_snip TEXT := 'CREATE TRIGGER update_secret_subject_access_updated_at BEFORE UPDATE ON secret_subject_access FOR EACH ROW EXECUTE FUNCT';
BEGIN
  EXECUTE $AETHER$CREATE TRIGGER update_secret_subject_access_updated_at
  BEFORE UPDATE ON secret_subject_access
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column()$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ================================================================
-- SOURCE: supabase/migrations/030_add_internationalization_fields.sql
-- ================================================================
-- ============================================================================
-- Migration: Add Internationalization and Educational Level Fields
-- ============================================================================
-- This migration adds fields to support multi-language and multi-audience
-- functionality while preserving all existing Dutch middle school functionality.
-- All new fields are nullable to ensure backward compatibility.
-- ============================================================================

-- Add educational level field to users table
DO $guard$
DECLARE
  v_step INT := 394;
  v_snip TEXT := 'ALTER TABLE public.users ADD COLUMN IF NOT EXISTS educational_level TEXT DEFAULT ''middle-school'' CHECK (educational_leve';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.users
ADD COLUMN IF NOT EXISTS educational_level TEXT DEFAULT 'middle-school' CHECK (educational_level IN ('middle-school', 'high-school', 'university', 'professional'))$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Add country code field for regional defaults
DO $guard$
DECLARE
  v_step INT := 395;
  v_snip TEXT := 'ALTER TABLE public.users ADD COLUMN IF NOT EXISTS country_code CHAR(2)';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.users
ADD COLUMN IF NOT EXISTS country_code CHAR(2)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Add curriculum system field for exam preparation
DO $guard$
DECLARE
  v_step INT := 396;
  v_snip TEXT := 'ALTER TABLE public.users ADD COLUMN IF NOT EXISTS curriculum_system TEXT';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.users
ADD COLUMN IF NOT EXISTS curriculum_system TEXT$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Add language preference field (in addition to existing language in preferences)
DO $guard$
DECLARE
  v_step INT := 397;
  v_snip TEXT := 'ALTER TABLE public.users ADD COLUMN IF NOT EXISTS language_code TEXT DEFAULT ''nl''';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.users
ADD COLUMN IF NOT EXISTS language_code TEXT DEFAULT 'nl'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Add onboarding completion tracking
DO $guard$
DECLARE
  v_step INT := 398;
  v_snip TEXT := 'ALTER TABLE public.users ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN DEFAULT FALSE';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.users
ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN DEFAULT FALSE$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 399;
  v_snip TEXT := 'ALTER TABLE public.users ADD COLUMN IF NOT EXISTS onboarding_completed_at TIMESTAMPTZ';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.users
ADD COLUMN IF NOT EXISTS onboarding_completed_at TIMESTAMPTZ$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Add learning goals (array for flexibility)
DO $guard$
DECLARE
  v_step INT := 400;
  v_snip TEXT := 'ALTER TABLE public.users ADD COLUMN IF NOT EXISTS learning_goals TEXT[]';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.users
ADD COLUMN IF NOT EXISTS learning_goals TEXT[]$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Add preferred domains for content recommendations
DO $guard$
DECLARE
  v_step INT := 401;
  v_snip TEXT := 'ALTER TABLE public.users ADD COLUMN IF NOT EXISTS preferred_domains TEXT[]';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.users
ADD COLUMN IF NOT EXISTS preferred_domains TEXT[]$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Add preferred subjects for content recommendations
DO $guard$
DECLARE
  v_step INT := 402;
  v_snip TEXT := 'ALTER TABLE public.users ADD COLUMN IF NOT EXISTS preferred_subjects TEXT[]';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.users
ADD COLUMN IF NOT EXISTS preferred_subjects TEXT[]$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Add selected subjects array (user's chosen subjects from onboarding)
DO $guard$
DECLARE
  v_step INT := 403;
  v_snip TEXT := 'ALTER TABLE public.users ADD COLUMN IF NOT EXISTS selected_subjects TEXT[]';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.users
ADD COLUMN IF NOT EXISTS selected_subjects TEXT[]$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Create index for educational level queries
DO $guard$
DECLARE
  v_step INT := 404;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_users_educational_level ON public.users(educational_level)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_users_educational_level ON public.users(educational_level)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Create index for country code queries
DO $guard$
DECLARE
  v_step INT := 405;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_users_country_code ON public.users(country_code)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_users_country_code ON public.users(country_code)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Create index for language code queries
DO $guard$
DECLARE
  v_step INT := 406;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_users_language_code ON public.users(language_code)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_users_language_code ON public.users(language_code)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Add comment to document the changes
DO $guard$
DECLARE
  v_step INT := 407;
  v_snip TEXT := 'COMMENT ON COLUMN public.users.educational_level IS ''Educational level: middle-school, high-school, university, or profe';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.users.educational_level IS 'Educational level: middle-school, high-school, university, or professional. Default is middle-school to preserve existing behavior.'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 408;
  v_snip TEXT := 'COMMENT ON COLUMN public.users.country_code IS ''ISO 3166-1 alpha-2 country code for regional content defaults.''';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.users.country_code IS 'ISO 3166-1 alpha-2 country code for regional content defaults.'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 409;
  v_snip TEXT := 'COMMENT ON COLUMN public.users.curriculum_system IS ''Curriculum system identifier (e.g., nl-vwo, us-ap-physics, uk-gcse)';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.users.curriculum_system IS 'Curriculum system identifier (e.g., nl-vwo, us-ap-physics, uk-gcse) for exam preparation.'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 410;
  v_snip TEXT := 'COMMENT ON COLUMN public.users.language_code IS ''User preferred language code (e.g., nl, en, es). Defaults to nl for Dut';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.users.language_code IS 'User preferred language code (e.g., nl, en, es). Defaults to nl for Dutch users.'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 411;
  v_snip TEXT := 'COMMENT ON COLUMN public.users.onboarding_completed IS ''Whether user has completed the internationalized onboarding flow';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.users.onboarding_completed IS 'Whether user has completed the internationalized onboarding flow.'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 412;
  v_snip TEXT := 'COMMENT ON COLUMN public.users.learning_goals IS ''Array of learning goals (e.g., exam-prep, skill-upgrade, certification';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.users.learning_goals IS 'Array of learning goals (e.g., exam-prep, skill-upgrade, certification).'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 413;
  v_snip TEXT := 'COMMENT ON COLUMN public.users.preferred_domains IS ''Array of preferred content domains (e.g., stem, languages, business';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.users.preferred_domains IS 'Array of preferred content domains (e.g., stem, languages, business).'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 414;
  v_snip TEXT := 'COMMENT ON COLUMN public.users.preferred_subjects IS ''Array of preferred subjects for recommendations.''';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.users.preferred_subjects IS 'Array of preferred subjects for recommendations.'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ============================================================================
-- Backward Compatibility Note
-- ============================================================================
-- Existing users will have:
-- - educational_level = 'middle-school' (default)
-- - language_code = 'nl' (default)
-- - onboarding_completed = false (default)
-- This ensures the existing Dutch middle school experience is preserved.
-- New users can go through updated onboarding to set these values.
-- ============================================================================

-- ================================================================
-- SOURCE: supabase/migrations/031_create_content_units_tables.sql
-- ================================================================
-- ============================================================================
-- Migration: Create Content Units Tables for Multi-Language Support
-- ============================================================================
-- This migration creates new tables for a more flexible, multi-language
-- content architecture. This is ADDITIVE - it does not remove or modify
-- existing JSON-based content system. Both systems can coexist.
-- ============================================================================

-- Core content units (language-agnostic)
DO $guard$
DECLARE
  v_step INT := 415;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS public.content_units ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), universal_id VARCHAR(2';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS public.content_units (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  universal_id VARCHAR(255) UNIQUE NOT NULL, -- Cross-language identifier
  domain VARCHAR(50) NOT NULL, -- 'stem', 'languages', 'humanities', 'business', 'arts', 'personal-development'
  subject VARCHAR(50) NOT NULL, -- 'physics', 'mathematics', 'english', etc.
  topic VARCHAR(50) NOT NULL, -- 'mechanics', 'algebra', 'grammar', etc.
  educational_levels TEXT[] NOT NULL DEFAULT ARRAY['middle-school'], -- Educational levels this content applies to
  difficulty_score INT CHECK (difficulty_score BETWEEN 1 AND 10) DEFAULT 5,
  prerequisite_ids UUID[] DEFAULT ARRAY[]::UUID[], -- References to other content_units
  tags TEXT[] DEFAULT ARRAY[]::TEXT[],
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  created_by UUID REFERENCES public.users(id),
  published_at TIMESTAMPTZ,
  is_featured BOOLEAN DEFAULT FALSE
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Content translations (language-specific content)
DO $guard$
DECLARE
  v_step INT := 416;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS public.content_translations ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), content_unit_id';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS public.content_translations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  content_unit_id UUID NOT NULL REFERENCES public.content_units(id) ON DELETE CASCADE,
  language_code VARCHAR(5) NOT NULL, -- 'nl', 'en', 'es', etc.
  title TEXT NOT NULL,
  description TEXT,
  content TEXT NOT NULL,
  examples JSONB DEFAULT '[]'::jsonb,
  cultural_context JSONB DEFAULT '{}'::jsonb,
  audio_url TEXT,
  video_url TEXT,
  translation_status VARCHAR(20) DEFAULT 'draft' CHECK (translation_status IN ('draft', 'review', 'published', 'archived')),
  translated_by UUID REFERENCES public.users(id),
  reviewed_by UUID REFERENCES public.users(id),
  ai_confidence_score DECIMAL(3,2), -- For machine-translated content (0.00 to 1.00)
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(content_unit_id, language_code)
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Curriculum alignments (country/level-specific)
DO $guard$
DECLARE
  v_step INT := 417;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS public.curriculum_alignments ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), content_unit_i';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS public.curriculum_alignments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  content_unit_id UUID NOT NULL REFERENCES public.content_units(id) ON DELETE CASCADE,
  country_code CHAR(2) NOT NULL, -- ISO 3166-1 alpha-2
  curriculum_system VARCHAR(50) NOT NULL, -- 'nl-vwo', 'us-ap-physics', 'uk-gcse', 'university-generic'
  educational_level TEXT NOT NULL CHECK (educational_level IN ('middle-school', 'high-school', 'university', 'professional')),
  chapter_unit VARCHAR(100),
  lesson_number INT,
  exam_weight DECIMAL(5,2), -- Exam weight percentage (0.00 to 100.00)
  related_topics TEXT[] DEFAULT ARRAY[]::TEXT[],
  external_id VARCHAR(255), -- Reference to external curriculum ID
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(content_unit_id, country_code, curriculum_system, educational_level)
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Learning paths (structured learning sequences)
DO $guard$
DECLARE
  v_step INT := 418;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS public.learning_paths ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), universal_id VARCHAR(';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS public.learning_paths (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  universal_id VARCHAR(255) UNIQUE NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  domain VARCHAR(50),
  educational_level TEXT NOT NULL CHECK (educational_level IN ('middle-school', 'high-school', 'university', 'professional')),
  estimated_hours INT,
  skill_tags TEXT[] DEFAULT ARRAY[]::TEXT[],
  prerequisite_path_ids UUID[] DEFAULT ARRAY[]::UUID[],
  is_certified BOOLEAN DEFAULT FALSE,
  certification_body VARCHAR(255),
  created_by UUID REFERENCES public.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Learning path steps
DO $guard$
DECLARE
  v_step INT := 419;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS public.learning_path_steps ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), learning_path_id';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS public.learning_path_steps (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  learning_path_id UUID NOT NULL REFERENCES public.learning_paths(id) ON DELETE CASCADE,
  content_unit_id UUID REFERENCES public.content_units(id),
  step_order INT NOT NULL,
  is_mandatory BOOLEAN DEFAULT TRUE,
  estimated_minutes INT,
  UNIQUE(learning_path_id, step_order)
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- User content progress (tracks progress across languages)
DO $guard$
DECLARE
  v_step INT := 420;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS public.user_content_progress ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), user_id UUID N';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS public.user_content_progress (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  content_unit_id UUID NOT NULL REFERENCES public.content_units(id) ON DELETE CASCADE,
  language_code VARCHAR(5) NOT NULL,
  status VARCHAR(20) DEFAULT 'not-started' CHECK (status IN ('not-started', 'in-progress', 'completed', 'mastered')),
  mastery_score DECIMAL(5,2) CHECK (mastery_score BETWEEN 0 AND 100) DEFAULT 0,
  last_studied_at TIMESTAMPTZ,
  total_study_time_seconds INT DEFAULT 0,
  review_count INT DEFAULT 0,
  UNIQUE(user_id, content_unit_id, language_code)
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ============================================================================
-- Indexes for Performance
-- ============================================================================

-- Content units indexes
DO $guard$
DECLARE
  v_step INT := 421;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_content_units_domain ON public.content_units(domain)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_content_units_domain ON public.content_units(domain)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 422;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_content_units_subject ON public.content_units(subject)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_content_units_subject ON public.content_units(subject)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 423;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_content_units_topic ON public.content_units(topic)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_content_units_topic ON public.content_units(topic)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 424;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_content_units_levels ON public.content_units USING GIN(educational_levels)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_content_units_levels ON public.content_units USING GIN(educational_levels)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 425;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_content_units_difficulty ON public.content_units(difficulty_score)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_content_units_difficulty ON public.content_units(difficulty_score)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 426;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_content_units_tags ON public.content_units USING GIN(tags)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_content_units_tags ON public.content_units USING GIN(tags)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 427;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_content_units_featured ON public.content_units(is_featured) WHERE is_featured = TRUE';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_content_units_featured ON public.content_units(is_featured) WHERE is_featured = TRUE$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Content translations indexes
DO $guard$
DECLARE
  v_step INT := 428;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_content_translations_unit ON public.content_translations(content_unit_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_content_translations_unit ON public.content_translations(content_unit_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 429;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_content_translations_language ON public.content_translations(language_code)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_content_translations_language ON public.content_translations(language_code)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 430;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_content_translations_status ON public.content_translations(translation_status)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_content_translations_status ON public.content_translations(translation_status)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 431;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_content_translations_published ON public.content_translations(translation_status) WHERE t';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_content_translations_published ON public.content_translations(translation_status) WHERE translation_status = 'published'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Curriculum alignments indexes
DO $guard$
DECLARE
  v_step INT := 432;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_curriculum_alignments_country ON public.curriculum_alignments(country_code)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_curriculum_alignments_country ON public.curriculum_alignments(country_code)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 433;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_curriculum_alignments_system ON public.curriculum_alignments(curriculum_system)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_curriculum_alignments_system ON public.curriculum_alignments(curriculum_system)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 434;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_curriculum_alignments_level ON public.curriculum_alignments(educational_level)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_curriculum_alignments_level ON public.curriculum_alignments(educational_level)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 435;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_curriculum_alignments_content ON public.curriculum_alignments(content_unit_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_curriculum_alignments_content ON public.curriculum_alignments(content_unit_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Learning paths indexes
DO $guard$
DECLARE
  v_step INT := 436;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_learning_paths_level ON public.learning_paths(educational_level)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_learning_paths_level ON public.learning_paths(educational_level)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 437;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_learning_paths_domain ON public.learning_paths(domain)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_learning_paths_domain ON public.learning_paths(domain)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 438;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_learning_paths_creator ON public.learning_paths(created_by)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_learning_paths_creator ON public.learning_paths(created_by)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 439;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_learning_paths_certified ON public.learning_paths(is_certified) WHERE is_certified = TRUE';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_learning_paths_certified ON public.learning_paths(is_certified) WHERE is_certified = TRUE$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Learning path steps indexes
DO $guard$
DECLARE
  v_step INT := 440;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_learning_path_steps_path ON public.learning_path_steps(learning_path_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_learning_path_steps_path ON public.learning_path_steps(learning_path_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 441;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_learning_path_steps_content ON public.learning_path_steps(content_unit_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_learning_path_steps_content ON public.learning_path_steps(content_unit_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- User progress indexes
DO $guard$
DECLARE
  v_step INT := 442;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_user_progress_user ON public.user_content_progress(user_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_user_progress_user ON public.user_content_progress(user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 443;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_user_progress_content ON public.user_content_progress(content_unit_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_user_progress_content ON public.user_content_progress(content_unit_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 444;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_user_progress_status ON public.user_content_progress(status)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_user_progress_status ON public.user_content_progress(status)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 445;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_user_progress_language ON public.user_content_progress(language_code)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_user_progress_language ON public.user_content_progress(language_code)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================

-- Enable RLS on all new tables
DO $guard$
DECLARE
  v_step INT := 446;
  v_snip TEXT := 'ALTER TABLE public.content_units ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.content_units ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 447;
  v_snip TEXT := 'ALTER TABLE public.content_translations ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.content_translations ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 448;
  v_snip TEXT := 'ALTER TABLE public.curriculum_alignments ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.curriculum_alignments ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 449;
  v_snip TEXT := 'ALTER TABLE public.learning_paths ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.learning_paths ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 450;
  v_snip TEXT := 'ALTER TABLE public.learning_path_steps ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.learning_path_steps ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 451;
  v_snip TEXT := 'ALTER TABLE public.user_content_progress ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.user_content_progress ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- RLS Policies for content_units (public read, authenticated write)
DO $guard$
DECLARE
  v_step INT := 452;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Anyone can view published content units" ON public.content_units';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Anyone can view published content units" ON public.content_units$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 453;
  v_snip TEXT := 'CREATE POLICY "Anyone can view published content units" ON public.content_units FOR SELECT USING (published_at IS NOT NU';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Anyone can view published content units" ON public.content_units FOR SELECT
  USING (published_at IS NOT NULL)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 454;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Authenticated users can create content units" ON public.content_units';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Authenticated users can create content units" ON public.content_units$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 455;
  v_snip TEXT := 'CREATE POLICY "Authenticated users can create content units" ON public.content_units FOR INSERT WITH CHECK (auth.uid() I';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Authenticated users can create content units" ON public.content_units FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 456;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can update own content units" ON public.content_units';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can update own content units" ON public.content_units$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 457;
  v_snip TEXT := 'CREATE POLICY "Users can update own content units" ON public.content_units FOR UPDATE USING (auth.uid() = created_by)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can update own content units" ON public.content_units FOR UPDATE
  USING (auth.uid() = created_by)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- RLS Policies for content_translations
DO $guard$
DECLARE
  v_step INT := 458;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Anyone can view published translations" ON public.content_translations';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Anyone can view published translations" ON public.content_translations$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 459;
  v_snip TEXT := 'CREATE POLICY "Anyone can view published translations" ON public.content_translations FOR SELECT USING (translation_stat';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Anyone can view published translations" ON public.content_translations FOR SELECT
  USING (translation_status = 'published')$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 460;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Authenticated users can create translations" ON public.content_translations';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Authenticated users can create translations" ON public.content_translations$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 461;
  v_snip TEXT := 'CREATE POLICY "Authenticated users can create translations" ON public.content_translations FOR INSERT WITH CHECK (auth.u';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Authenticated users can create translations" ON public.content_translations FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 462;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can update own translations" ON public.content_translations';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can update own translations" ON public.content_translations$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 463;
  v_snip TEXT := 'CREATE POLICY "Users can update own translations" ON public.content_translations FOR UPDATE USING (auth.uid() = translat';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can update own translations" ON public.content_translations FOR UPDATE
  USING (auth.uid() = translated_by)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- RLS Policies for curriculum_alignments (public read)
DO $guard$
DECLARE
  v_step INT := 464;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Anyone can view curriculum alignments" ON public.curriculum_alignments';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Anyone can view curriculum alignments" ON public.curriculum_alignments$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 465;
  v_snip TEXT := 'CREATE POLICY "Anyone can view curriculum alignments" ON public.curriculum_alignments FOR SELECT USING (true)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Anyone can view curriculum alignments" ON public.curriculum_alignments FOR SELECT
  USING (true)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 466;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Admin users can manage curriculum alignments" ON public.curriculum_alignments';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Admin users can manage curriculum alignments" ON public.curriculum_alignments$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 467;
  v_snip TEXT := 'CREATE POLICY "Admin users can manage curriculum alignments" ON public.curriculum_alignments FOR ALL USING (auth.uid() I';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Admin users can manage curriculum alignments" ON public.curriculum_alignments FOR ALL
  USING (auth.uid() IS NOT NULL)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

 -- TODO: Add admin role check

-- RLS Policies for learning_paths
DO $guard$
DECLARE
  v_step INT := 468;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Anyone can view published learning paths" ON public.learning_paths';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Anyone can view published learning paths" ON public.learning_paths$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 469;
  v_snip TEXT := 'CREATE POLICY "Anyone can view published learning paths" ON public.learning_paths FOR SELECT USING (true)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Anyone can view published learning paths" ON public.learning_paths FOR SELECT
  USING (true)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 470;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Authenticated users can create learning paths" ON public.learning_paths';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Authenticated users can create learning paths" ON public.learning_paths$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 471;
  v_snip TEXT := 'CREATE POLICY "Authenticated users can create learning paths" ON public.learning_paths FOR INSERT WITH CHECK (auth.uid()';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Authenticated users can create learning paths" ON public.learning_paths FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 472;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can update own learning paths" ON public.learning_paths';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can update own learning paths" ON public.learning_paths$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 473;
  v_snip TEXT := 'CREATE POLICY "Users can update own learning paths" ON public.learning_paths FOR UPDATE USING (auth.uid() = created_by)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can update own learning paths" ON public.learning_paths FOR UPDATE
  USING (auth.uid() = created_by)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- RLS Policies for learning_path_steps
DO $guard$
DECLARE
  v_step INT := 474;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Anyone can view learning path steps" ON public.learning_path_steps';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Anyone can view learning path steps" ON public.learning_path_steps$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 475;
  v_snip TEXT := 'CREATE POLICY "Anyone can view learning path steps" ON public.learning_path_steps FOR SELECT USING (true)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Anyone can view learning path steps" ON public.learning_path_steps FOR SELECT
  USING (true)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 476;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Path creators can manage steps" ON public.learning_path_steps';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Path creators can manage steps" ON public.learning_path_steps$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 477;
  v_snip TEXT := 'CREATE POLICY "Path creators can manage steps" ON public.learning_path_steps FOR ALL USING ( EXISTS ( SELECT 1 FROM publ';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Path creators can manage steps" ON public.learning_path_steps FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.learning_paths
      WHERE id = learning_path_steps.learning_path_id
      AND created_by = auth.uid()
    )
  )$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- RLS Policies for user_content_progress
DO $guard$
DECLARE
  v_step INT := 478;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can view own progress" ON public.user_content_progress';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can view own progress" ON public.user_content_progress$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 479;
  v_snip TEXT := 'CREATE POLICY "Users can view own progress" ON public.user_content_progress FOR SELECT USING (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can view own progress" ON public.user_content_progress FOR SELECT
  USING (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 480;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can insert own progress" ON public.user_content_progress';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can insert own progress" ON public.user_content_progress$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 481;
  v_snip TEXT := 'CREATE POLICY "Users can insert own progress" ON public.user_content_progress FOR INSERT WITH CHECK (auth.uid() = user_i';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can insert own progress" ON public.user_content_progress FOR INSERT
  WITH CHECK (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 482;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can update own progress" ON public.user_content_progress';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can update own progress" ON public.user_content_progress$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 483;
  v_snip TEXT := 'CREATE POLICY "Users can update own progress" ON public.user_content_progress FOR UPDATE USING (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can update own progress" ON public.user_content_progress FOR UPDATE
  USING (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ============================================================================
-- Comments for Documentation
-- ============================================================================

DO $guard$
DECLARE
  v_step INT := 484;
  v_snip TEXT := 'COMMENT ON TABLE public.content_units IS ''Language-agnostic content units that can have multiple translations.''';
BEGIN
  EXECUTE $AETHER$COMMENT ON TABLE public.content_units IS 'Language-agnostic content units that can have multiple translations.'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 485;
  v_snip TEXT := 'COMMENT ON TABLE public.content_translations IS ''Language-specific translations of content units.''';
BEGIN
  EXECUTE $AETHER$COMMENT ON TABLE public.content_translations IS 'Language-specific translations of content units.'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 486;
  v_snip TEXT := 'COMMENT ON TABLE public.curriculum_alignments IS ''Maps content units to specific country curriculum systems.''';
BEGIN
  EXECUTE $AETHER$COMMENT ON TABLE public.curriculum_alignments IS 'Maps content units to specific country curriculum systems.'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 487;
  v_snip TEXT := 'COMMENT ON TABLE public.learning_paths IS ''Structured learning sequences for guided study.''';
BEGIN
  EXECUTE $AETHER$COMMENT ON TABLE public.learning_paths IS 'Structured learning sequences for guided study.'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 488;
  v_snip TEXT := 'COMMENT ON TABLE public.learning_path_steps IS ''Individual steps within a learning path.''';
BEGIN
  EXECUTE $AETHER$COMMENT ON TABLE public.learning_path_steps IS 'Individual steps within a learning path.'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 489;
  v_snip TEXT := 'COMMENT ON TABLE public.user_content_progress IS ''Tracks user progress across different content units and languages.''';
BEGIN
  EXECUTE $AETHER$COMMENT ON TABLE public.user_content_progress IS 'Tracks user progress across different content units and languages.'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 490;
  v_snip TEXT := 'COMMENT ON COLUMN public.content_units.universal_id IS ''Stable identifier that remains the same across all translations ';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.content_units.universal_id IS 'Stable identifier that remains the same across all translations of this content.'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 491;
  v_snip TEXT := 'COMMENT ON COLUMN public.content_units.educational_levels IS ''Array of educational levels this content applies to.''';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.content_units.educational_levels IS 'Array of educational levels this content applies to.'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 492;
  v_snip TEXT := 'COMMENT ON COLUMN public.content_translations.ai_confidence_score IS ''Confidence score for machine translations (0.00 to';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.content_translations.ai_confidence_score IS 'Confidence score for machine translations (0.00 to 1.00). NULL for human translations.'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 493;
  v_snip TEXT := 'COMMENT ON COLUMN public.curriculum_alignments.exam_weight IS ''Weight of this content in the exam as a percentage (0-100';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.curriculum_alignments.exam_weight IS 'Weight of this content in the exam as a percentage (0-100).'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ============================================================================
-- Backward Compatibility Note
-- ============================================================================
-- This migration creates NEW tables and does NOT modify existing tables.
-- The existing JSON-based content system continues to work unchanged.
-- Content can be gradually migrated to the new system over time.
-- ============================================================================

-- ================================================================
-- SOURCE: supabase/migrations/033_create_books_schema.sql
-- ================================================================
-- ============================================================================
-- Migration: Create Books Schema
-- ============================================================================
-- This migration creates the database schema for the book library feature.
-- Books are stored in JSON files (content), but metadata and user progress
-- are tracked in Supabase with row-level security.
-- ============================================================================

-- Books catalog metadata
DO $guard$
DECLARE
  v_step INT := 494;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS public.books ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), slug TEXT UNIQUE NOT NULL, tit';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS public.books (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  author TEXT NOT NULL,
  description TEXT,
  topic TEXT,
  languages TEXT[] DEFAULT ARRAY['en'],
  formats TEXT[] DEFAULT ARRAY['concise'],
  reading_time_concise INTEGER,
  reading_time_detailed INTEGER,
  cover_config JSONB,
  collections TEXT[],
  published_at TIMESTAMPTZ,
  status TEXT DEFAULT 'published' CHECK (status IN ('draft', 'published', 'withdrawn')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- User book progress
DO $guard$
DECLARE
  v_step INT := 495;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS public.user_book_progress ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), user_id UUID REFE';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS public.user_book_progress (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  book_id UUID REFERENCES public.books(id) ON DELETE CASCADE,
  current_chapter_id TEXT,
  progress_percent INTEGER DEFAULT 0,
  last_position INTEGER DEFAULT 0,
  selected_language TEXT DEFAULT 'en',
  selected_format TEXT DEFAULT 'concise',
  is_completed BOOLEAN DEFAULT FALSE,
  last_opened_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, book_id)
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- User saved books (bookmarks)
DO $guard$
DECLARE
  v_step INT := 496;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS public.user_saved_books ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), user_id UUID REFERE';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS public.user_saved_books (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  book_id UUID REFERENCES public.books(id) ON DELETE CASCADE,
  saved_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, book_id)
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Book highlights
DO $guard$
DECLARE
  v_step INT := 497;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS public.book_highlights ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), user_id UUID REFEREN';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS public.book_highlights (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  book_id UUID REFERENCES public.books(id) ON DELETE CASCADE,
  chapter_id TEXT,
  text TEXT NOT NULL,
  position INTEGER,
  color TEXT DEFAULT '#fbbf24',
  note TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Book notes
DO $guard$
DECLARE
  v_step INT := 498;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS public.book_notes ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), user_id UUID REFERENCES a';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS public.book_notes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  book_id UUID REFERENCES public.books(id) ON DELETE CASCADE,
  chapter_id TEXT,
  title TEXT,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ============================================================================
-- Indexes
-- ============================================================================

DO $guard$
DECLARE
  v_step INT := 499;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_books_topic ON public.books(topic)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_books_topic ON public.books(topic)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 500;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_books_status ON public.books(status)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_books_status ON public.books(status)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 501;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_books_slug ON public.books(slug)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_books_slug ON public.books(slug)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 502;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_user_book_progress_user ON public.user_book_progress(user_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_user_book_progress_user ON public.user_book_progress(user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 503;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_user_book_progress_book ON public.user_book_progress(book_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_user_book_progress_book ON public.user_book_progress(book_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 504;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_user_saved_books_user ON public.user_saved_books(user_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_user_saved_books_user ON public.user_saved_books(user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 505;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_user_saved_books_book ON public.user_saved_books(book_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_user_saved_books_book ON public.user_saved_books(book_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 506;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_book_highlights_user_book ON public.book_highlights(user_id, book_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_book_highlights_user_book ON public.book_highlights(user_id, book_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 507;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_book_notes_user_book ON public.book_notes(user_id, book_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_book_notes_user_book ON public.book_notes(user_id, book_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ============================================================================
-- Row Level Security
-- ============================================================================

DO $guard$
DECLARE
  v_step INT := 508;
  v_snip TEXT := 'ALTER TABLE public.books ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.books ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 509;
  v_snip TEXT := 'ALTER TABLE public.user_book_progress ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.user_book_progress ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 510;
  v_snip TEXT := 'ALTER TABLE public.user_saved_books ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.user_saved_books ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 511;
  v_snip TEXT := 'ALTER TABLE public.book_highlights ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.book_highlights ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 512;
  v_snip TEXT := 'ALTER TABLE public.book_notes ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.book_notes ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ============================================================================
-- Policies
-- ============================================================================

-- Books are publicly readable
DO $guard$
DECLARE
  v_step INT := 513;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Books are publicly readable" ON public.books';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Books are publicly readable" ON public.books$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 514;
  v_snip TEXT := 'CREATE POLICY "Books are publicly readable" ON public.books FOR SELECT USING (true)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Books are publicly readable" ON public.books
  FOR SELECT USING (true)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Only admins can insert/update/delete books (for now)
DO $guard$
DECLARE
  v_step INT := 515;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Only admins can manage books" ON public.books';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Only admins can manage books" ON public.books$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 516;
  v_snip TEXT := 'CREATE POLICY "Only admins can manage books" ON public.books FOR ALL USING (false)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Only admins can manage books" ON public.books
  FOR ALL USING (false)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Users manage own book progress
DO $guard$
DECLARE
  v_step INT := 517;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users manage own book progress" ON public.user_book_progress';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users manage own book progress" ON public.user_book_progress$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 518;
  v_snip TEXT := 'CREATE POLICY "Users manage own book progress" ON public.user_book_progress FOR ALL USING (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users manage own book progress" ON public.user_book_progress
  FOR ALL USING (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Users manage own saved books
DO $guard$
DECLARE
  v_step INT := 519;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users manage own saved books" ON public.user_saved_books';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users manage own saved books" ON public.user_saved_books$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 520;
  v_snip TEXT := 'CREATE POLICY "Users manage own saved books" ON public.user_saved_books FOR ALL USING (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users manage own saved books" ON public.user_saved_books
  FOR ALL USING (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Users manage own highlights
DO $guard$
DECLARE
  v_step INT := 521;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users manage own highlights" ON public.book_highlights';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users manage own highlights" ON public.book_highlights$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 522;
  v_snip TEXT := 'CREATE POLICY "Users manage own highlights" ON public.book_highlights FOR ALL USING (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users manage own highlights" ON public.book_highlights
  FOR ALL USING (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Users manage own notes
DO $guard$
DECLARE
  v_step INT := 523;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users manage own notes" ON public.book_notes';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users manage own notes" ON public.book_notes$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 524;
  v_snip TEXT := 'CREATE POLICY "Users manage own notes" ON public.book_notes FOR ALL USING (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users manage own notes" ON public.book_notes
  FOR ALL USING (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ============================================================================
-- Comments
-- ============================================================================

DO $guard$
DECLARE
  v_step INT := 525;
  v_snip TEXT := 'COMMENT ON TABLE public.books IS ''Book catalog metadata. Content stored in JSON files.''';
BEGIN
  EXECUTE $AETHER$COMMENT ON TABLE public.books IS 'Book catalog metadata. Content stored in JSON files.'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 526;
  v_snip TEXT := 'COMMENT ON TABLE public.user_book_progress IS ''Per-user reading position and progress for books.''';
BEGIN
  EXECUTE $AETHER$COMMENT ON TABLE public.user_book_progress IS 'Per-user reading position and progress for books.'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 527;
  v_snip TEXT := 'COMMENT ON TABLE public.user_saved_books IS ''User bookmarks and personal library.''';
BEGIN
  EXECUTE $AETHER$COMMENT ON TABLE public.user_saved_books IS 'User bookmarks and personal library.'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 528;
  v_snip TEXT := 'COMMENT ON TABLE public.book_highlights IS ''Highlighted text and location in book summaries.''';
BEGIN
  EXECUTE $AETHER$COMMENT ON TABLE public.book_highlights IS 'Highlighted text and location in book summaries.'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 529;
  v_snip TEXT := 'COMMENT ON TABLE public.book_notes IS ''Personal notes linked to books or chapters.''';
BEGIN
  EXECUTE $AETHER$COMMENT ON TABLE public.book_notes IS 'Personal notes linked to books or chapters.'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 530;
  v_snip TEXT := 'COMMENT ON COLUMN public.books.slug IS ''URL-friendly identifier for the book.''';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.books.slug IS 'URL-friendly identifier for the book.'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 531;
  v_snip TEXT := 'COMMENT ON COLUMN public.books.languages IS ''Available summary languages (e.g., en, nl, es).''';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.books.languages IS 'Available summary languages (e.g., en, nl, es).'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 532;
  v_snip TEXT := 'COMMENT ON COLUMN public.books.formats IS ''Available summary formats (concise, detailed).''';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.books.formats IS 'Available summary formats (concise, detailed).'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 533;
  v_snip TEXT := 'COMMENT ON COLUMN public.books.cover_config IS ''Custom cover styling (colors, icon).''';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.books.cover_config IS 'Custom cover styling (colors, icon).'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 534;
  v_snip TEXT := 'COMMENT ON COLUMN public.books.collections IS ''Curated collection names the book belongs to.''';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.books.collections IS 'Curated collection names the book belongs to.'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 535;
  v_snip TEXT := 'COMMENT ON COLUMN public.books.status IS ''Publication status: draft, published, or withdrawn.''';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.books.status IS 'Publication status: draft, published, or withdrawn.'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 536;
  v_snip TEXT := 'COMMENT ON COLUMN public.user_book_progress.current_chapter_id IS ''ID of the chapter the user is currently reading.''';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.user_book_progress.current_chapter_id IS 'ID of the chapter the user is currently reading.'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 537;
  v_snip TEXT := 'COMMENT ON COLUMN public.user_book_progress.progress_percent IS ''Reading progress (0-100).''';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.user_book_progress.progress_percent IS 'Reading progress (0-100).'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 538;
  v_snip TEXT := 'COMMENT ON COLUMN public.user_book_progress.selected_language IS ''User preferred language for this book.''';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.user_book_progress.selected_language IS 'User preferred language for this book.'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 539;
  v_snip TEXT := 'COMMENT ON COLUMN public.user_book_progress.selected_format IS ''User preferred format (concise/detailed).''';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.user_book_progress.selected_format IS 'User preferred format (concise/detailed).'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 540;
  v_snip TEXT := 'COMMENT ON COLUMN public.user_book_progress.is_completed IS ''Whether user has marked book as completed.''';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.user_book_progress.is_completed IS 'Whether user has marked book as completed.'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 541;
  v_snip TEXT := 'COMMENT ON COLUMN public.book_highlights.color IS ''Highlight color (hex code).''';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.book_highlights.color IS 'Highlight color (hex code).'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 542;
  v_snip TEXT := 'COMMENT ON COLUMN public.book_highlights.position IS ''Character position in the chapter text.''';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.book_highlights.position IS 'Character position in the chapter text.'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ============================================================================
-- Trigger for updated_at
-- ============================================================================

DO $guard$
DECLARE
  v_step INT := 543;
  v_snip TEXT := 'CREATE OR REPLACE FUNCTION update_updated_at_column() RETURNS TRIGGER AS $$ BEGIN NEW.updated_at = NOW(); RETURN NEW; EN';
BEGIN
  EXECUTE $AETHER$CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 544;
  v_snip TEXT := 'DROP TRIGGER IF EXISTS update_books_updated_at ON public.books';
BEGIN
  EXECUTE $AETHER$DROP TRIGGER IF EXISTS update_books_updated_at ON public.books$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 545;
  v_snip TEXT := 'CREATE TRIGGER update_books_updated_at BEFORE UPDATE ON public.books FOR EACH ROW EXECUTE FUNCTION update_updated_at_col';
BEGIN
  EXECUTE $AETHER$CREATE TRIGGER update_books_updated_at
  BEFORE UPDATE ON public.books
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column()$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 546;
  v_snip TEXT := 'DROP TRIGGER IF EXISTS update_user_book_progress_updated_at ON public.user_book_progress';
BEGIN
  EXECUTE $AETHER$DROP TRIGGER IF EXISTS update_user_book_progress_updated_at ON public.user_book_progress$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 547;
  v_snip TEXT := 'CREATE TRIGGER update_user_book_progress_updated_at BEFORE UPDATE ON public.user_book_progress FOR EACH ROW EXECUTE FUNC';
BEGIN
  EXECUTE $AETHER$CREATE TRIGGER update_user_book_progress_updated_at
  BEFORE UPDATE ON public.user_book_progress
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column()$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 548;
  v_snip TEXT := 'DROP TRIGGER IF EXISTS update_book_notes_updated_at ON public.book_notes';
BEGIN
  EXECUTE $AETHER$DROP TRIGGER IF EXISTS update_book_notes_updated_at ON public.book_notes$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 549;
  v_snip TEXT := 'CREATE TRIGGER update_book_notes_updated_at BEFORE UPDATE ON public.book_notes FOR EACH ROW EXECUTE FUNCTION update_upda';
BEGIN
  EXECUTE $AETHER$CREATE TRIGGER update_book_notes_updated_at
  BEFORE UPDATE ON public.book_notes
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column()$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ================================================================
-- SOURCE: supabase/migrations/034_add_learning_set_source_metadata.sql
-- ================================================================
-- ============================================================================
-- Migration: Add Source Metadata to Study Sets
-- ============================================================================
-- This migration adds fields to study_sets to track whether a set was
-- created from a book or other source. This enables Phase 2 book integration.
-- ============================================================================

-- Add source type field
DO $guard$
DECLARE
  v_step INT := 550;
  v_snip TEXT := 'ALTER TABLE public.study_sets ADD COLUMN IF NOT EXISTS source_type TEXT CHECK (source_type IN (''manual'', ''book'', ''upload';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.study_sets
ADD COLUMN IF NOT EXISTS source_type TEXT CHECK (source_type IN ('manual', 'book', 'upload', 'path'))$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Add source book ID field
DO $guard$
DECLARE
  v_step INT := 551;
  v_snip TEXT := 'ALTER TABLE public.study_sets ADD COLUMN IF NOT EXISTS source_book_id UUID REFERENCES public.books(id) ON DELETE SET NUL';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.study_sets
ADD COLUMN IF NOT EXISTS source_book_id UUID REFERENCES public.books(id) ON DELETE SET NULL$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Add source chapters field (array of chapter IDs)
DO $guard$
DECLARE
  v_step INT := 552;
  v_snip TEXT := 'ALTER TABLE public.study_sets ADD COLUMN IF NOT EXISTS source_chapters TEXT[]';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.study_sets
ADD COLUMN IF NOT EXISTS source_chapters TEXT[]$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Add source language field
DO $guard$
DECLARE
  v_step INT := 553;
  v_snip TEXT := 'ALTER TABLE public.study_sets ADD COLUMN IF NOT EXISTS source_language TEXT';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.study_sets
ADD COLUMN IF NOT EXISTS source_language TEXT$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Add index for book source queries
DO $guard$
DECLARE
  v_step INT := 554;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_study_sets_source_book ON public.study_sets(source_book_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_study_sets_source_book ON public.study_sets(source_book_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Add index for source type queries
DO $guard$
DECLARE
  v_step INT := 555;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_study_sets_source_type ON public.study_sets(source_type)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_study_sets_source_type ON public.study_sets(source_type)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Add comments
DO $guard$
DECLARE
  v_step INT := 556;
  v_snip TEXT := 'COMMENT ON COLUMN public.study_sets.source_type IS ''Source of the study set: manual, book, upload, or learning path''';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.study_sets.source_type IS 'Source of the study set: manual, book, upload, or learning path'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 557;
  v_snip TEXT := 'COMMENT ON COLUMN public.study_sets.source_book_id IS ''ID of the book this set was created from (if applicable)''';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.study_sets.source_book_id IS 'ID of the book this set was created from (if applicable)'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 558;
  v_snip TEXT := 'COMMENT ON COLUMN public.study_sets.source_chapters IS ''Array of chapter IDs from the source book''';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.study_sets.source_chapters IS 'Array of chapter IDs from the source book'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 559;
  v_snip TEXT := 'COMMENT ON COLUMN public.study_sets.source_language IS ''Language of the source content''';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.study_sets.source_language IS 'Language of the source content'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ============================================================================
-- Backward Compatibility Note
-- ============================================================================
-- Existing study sets will have source_type = NULL (treated as manual)
-- New book-generated sets will have source_type = 'book' with source metadata
-- This ensures all existing functionality continues to work unchanged
-- ============================================================================

-- ================================================================
-- SOURCE: supabase/migrations/036_english_schema_names.sql
-- ================================================================
-- ============================================================================
-- Migration 036: Rename Dutch DB columns and enum values to English
--
-- Idempotent: safe to run on a fresh database, a partially migrated one, or
-- to re-run. Column renames are applied only when the old name still exists;
-- value conversions and constraint rebuilds are safe to repeat.
-- ============================================================================

-- 1. Column renames (only where the Dutch name still exists) ------------------
DO $guard$
DECLARE
  v_step INT := 560;
  v_snip TEXT := 'DO $$ DECLARE r RECORD; BEGIN FOR r IN SELECT * FROM (VALUES -- error_log (''error_log'',''vak'',''subject''), (''error_log'',''h';
BEGIN
  EXECUTE $AETHER$DO $$
DECLARE r RECORD;
BEGIN
  FOR r IN
    SELECT * FROM (VALUES
      -- error_log
      ('error_log','vak','subject'),
      ('error_log','hoofdstuk','chapter'),
      ('error_log','onderwerp','topic'),
      ('error_log','vraag','question'),
      ('error_log','mijn_antwoord','my_answer'),
      ('error_log','correct_antwoord','correct_answer'),
      ('error_log','fouttype','error_type'),
      ('error_log','oorzaak','cause'),
      ('error_log','nieuwe_regel','new_rule'),
      ('error_log','herhaalstatus','review_status'),
      ('error_log','volgende_herhaling','next_review'),
      ('error_log','datum','log_date'),
      -- active_recall_questions
      ('active_recall_questions','vak','subject'),
      ('active_recall_questions','onderwerp','topic'),
      ('active_recall_questions','vraag','question'),
      ('active_recall_questions','correct_antwoord','correct_answer'),
      ('active_recall_questions','uitleg','explanation'),
      -- spaced_repetition_items
      ('spaced_repetition_items','vak','subject'),
      ('spaced_repetition_items','onderwerp','topic'),
      ('spaced_repetition_items','vraag','question'),
      ('spaced_repetition_items','antwoord','answer'),
      -- daily_quiz_questions
      ('daily_quiz_questions','vak','subject'),
      ('daily_quiz_questions','onderwerp','topic'),
      ('daily_quiz_questions','vraag','question'),
      ('daily_quiz_questions','correct_antwoord','correct_answer'),
      ('daily_quiz_questions','uitleg','explanation'),
      ('daily_quiz_questions','moeilijkheid','difficulty')
    ) AS t(tbl, old_name, new_name)
  LOOP
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = r.tbl AND column_name = r.old_name
    ) AND NOT EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = r.tbl AND column_name = r.new_name
    ) THEN
      EXECUTE format('ALTER TABLE public.%I RENAME COLUMN %I TO %I', r.tbl, r.old_name, r.new_name);
    END IF;
  END LOOP;
END $$$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- 2. error_log.review_status --------------------------------------------------
DO $guard$
DECLARE
  v_step INT := 561;
  v_snip TEXT := 'ALTER TABLE public.error_log DROP CONSTRAINT IF EXISTS error_log_herhaalstatus_check';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.error_log DROP CONSTRAINT IF EXISTS error_log_herhaalstatus_check$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 562;
  v_snip TEXT := 'ALTER TABLE public.error_log DROP CONSTRAINT IF EXISTS error_log_review_status_check';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.error_log DROP CONSTRAINT IF EXISTS error_log_review_status_check$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 563;
  v_snip TEXT := 'UPDATE public.error_log SET review_status = CASE review_status WHEN ''nieuw'' THEN ''new'' WHEN ''leren'' THEN ''learning'' WHEN';
BEGIN
  EXECUTE $AETHER$UPDATE public.error_log SET review_status = CASE review_status
  WHEN 'nieuw' THEN 'new'
  WHEN 'leren' THEN 'learning'
  WHEN 'herhalen' THEN 'reviewing'
  WHEN 'beheerst' THEN 'mastered'
  ELSE review_status END$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 564;
  v_snip TEXT := 'ALTER TABLE public.error_log ADD CONSTRAINT error_log_review_status_check CHECK (review_status IN (''new'', ''learning'', ''r';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.error_log
  ADD CONSTRAINT error_log_review_status_check
  CHECK (review_status IN ('new', 'learning', 'reviewing', 'mastered'))$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- 3. active_recall_questions.difficulty ---------------------------------------
DO $guard$
DECLARE
  v_step INT := 565;
  v_snip TEXT := 'ALTER TABLE public.active_recall_questions DROP CONSTRAINT IF EXISTS active_recall_questions_difficulty_check';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.active_recall_questions DROP CONSTRAINT IF EXISTS active_recall_questions_difficulty_check$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 566;
  v_snip TEXT := 'UPDATE public.active_recall_questions SET difficulty = CASE difficulty WHEN ''makkelijk'' THEN ''easy'' WHEN ''gemiddeld'' THE';
BEGIN
  EXECUTE $AETHER$UPDATE public.active_recall_questions SET difficulty = CASE difficulty
  WHEN 'makkelijk' THEN 'easy'
  WHEN 'gemiddeld' THEN 'medium'
  WHEN 'moeilijk' THEN 'hard'
  ELSE difficulty END$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 567;
  v_snip TEXT := 'ALTER TABLE public.active_recall_questions ADD CONSTRAINT active_recall_questions_difficulty_check CHECK (difficulty IN ';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.active_recall_questions
  ADD CONSTRAINT active_recall_questions_difficulty_check
  CHECK (difficulty IN ('easy', 'medium', 'hard'))$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- 4. spaced_repetition_items --------------------------------------------------
-- (column renames handled above; no constrained values)

-- 5. daily_quiz_questions.difficulty ------------------------------------------
DO $guard$
DECLARE
  v_step INT := 568;
  v_snip TEXT := 'ALTER TABLE public.daily_quiz_questions DROP CONSTRAINT IF EXISTS daily_quiz_questions_moeilijkheid_check';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.daily_quiz_questions DROP CONSTRAINT IF EXISTS daily_quiz_questions_moeilijkheid_check$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 569;
  v_snip TEXT := 'ALTER TABLE public.daily_quiz_questions DROP CONSTRAINT IF EXISTS daily_quiz_questions_difficulty_check';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.daily_quiz_questions DROP CONSTRAINT IF EXISTS daily_quiz_questions_difficulty_check$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 570;
  v_snip TEXT := 'UPDATE public.daily_quiz_questions SET difficulty = CASE difficulty WHEN ''makkelijk'' THEN ''easy'' WHEN ''gemiddeld'' THEN ''';
BEGIN
  EXECUTE $AETHER$UPDATE public.daily_quiz_questions SET difficulty = CASE difficulty
  WHEN 'makkelijk' THEN 'easy'
  WHEN 'gemiddeld' THEN 'medium'
  WHEN 'moeilijk' THEN 'hard'
  ELSE difficulty END$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 571;
  v_snip TEXT := 'ALTER TABLE public.daily_quiz_questions ADD CONSTRAINT daily_quiz_questions_difficulty_check CHECK (difficulty IN (''easy';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.daily_quiz_questions
  ADD CONSTRAINT daily_quiz_questions_difficulty_check
  CHECK (difficulty IN ('easy', 'medium', 'hard'))$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- 6. calendar_events.event_type ------------------------------------------------
DO $guard$
DECLARE
  v_step INT := 572;
  v_snip TEXT := 'ALTER TABLE public.calendar_events DROP CONSTRAINT IF EXISTS calendar_events_event_type_check';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.calendar_events DROP CONSTRAINT IF EXISTS calendar_events_event_type_check$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 573;
  v_snip TEXT := 'UPDATE public.calendar_events SET event_type = CASE event_type WHEN ''toets'' THEN ''test'' WHEN ''examen'' THEN ''exam'' WHEN ''';
BEGIN
  EXECUTE $AETHER$UPDATE public.calendar_events SET event_type = CASE event_type
  WHEN 'toets' THEN 'test'
  WHEN 'examen' THEN 'exam'
  WHEN 'huiswerk' THEN 'homework'
  WHEN 'les' THEN 'lesson'
  ELSE event_type END$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 574;
  v_snip TEXT := 'ALTER TABLE public.calendar_events ADD CONSTRAINT calendar_events_event_type_check CHECK (event_type IN (''test'', ''exam'',';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.calendar_events
  ADD CONSTRAINT calendar_events_event_type_check
  CHECK (event_type IN ('test', 'exam', 'homework', 'lesson', 'project', 'other'))$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- 7-10. Remaining tables — guarded: some migrations were never applied to
-- every environment, so each block only runs if its table exists.
DO $guard$
DECLARE
  v_step INT := 575;
  v_snip TEXT := 'DO $$ BEGIN -- tasks.status IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = ''public'' AND table_';
BEGIN
  EXECUTE $AETHER$DO $$
BEGIN
  -- tasks.status
  IF EXISTS (SELECT 1 FROM information_schema.columns
             WHERE table_schema = 'public' AND table_name = 'tasks' AND column_name = 'status') THEN
    EXECUTE 'ALTER TABLE public.tasks DROP CONSTRAINT IF EXISTS tasks_status_check';
    EXECUTE $u$UPDATE public.tasks SET status = CASE status
      WHEN 'bezig' THEN 'in_progress' WHEN 'klaar' THEN 'done' ELSE status END$u$;
    EXECUTE $u$ALTER TABLE public.tasks ADD CONSTRAINT tasks_status_check
      CHECK (status IN ('todo','in_progress','review','done'))$u$;
  END IF;

  -- subjects.exam_relevance (values only, no constraint)
  IF EXISTS (SELECT 1 FROM information_schema.columns
             WHERE table_schema = 'public' AND table_name = 'subjects' AND column_name = 'exam_relevance') THEN
    EXECUTE $u$UPDATE public.subjects SET exam_relevance = CASE exam_relevance
      WHEN 'laag' THEN 'low' WHEN 'normaal' THEN 'normal' WHEN 'hoog' THEN 'high'
      ELSE exam_relevance END$u$;
  END IF;

  -- mastery_tracking.status
  IF EXISTS (SELECT 1 FROM information_schema.columns
             WHERE table_schema = 'public' AND table_name = 'mastery_tracking' AND column_name = 'status') THEN
    EXECUTE 'ALTER TABLE public.mastery_tracking DROP CONSTRAINT IF EXISTS mastery_tracking_status_check';
    EXECUTE $u$UPDATE public.mastery_tracking SET status = CASE status
      WHEN 'nieuw' THEN 'new' WHEN 'leren' THEN 'learning'
      WHEN 'herhalen' THEN 'reviewing' WHEN 'beheerst' THEN 'mastered'
      ELSE status END$u$;
    EXECUTE $u$ALTER TABLE public.mastery_tracking ADD CONSTRAINT mastery_tracking_status_check
      CHECK (status IN ('new','learning','reviewing','mastered'))$u$;
  END IF;

  -- subject_tests.risk_level
  IF EXISTS (SELECT 1 FROM information_schema.columns
             WHERE table_schema = 'public' AND table_name = 'subject_tests' AND column_name = 'risk_level') THEN
    EXECUTE 'ALTER TABLE public.subject_tests DROP CONSTRAINT IF EXISTS subject_tests_risk_level_check';
    EXECUTE $u$UPDATE public.subject_tests SET risk_level = CASE risk_level
      WHEN 'laag' THEN 'low' WHEN 'gemiddeld' THEN 'medium' WHEN 'hoog' THEN 'high'
      ELSE risk_level END$u$;
    EXECUTE $u$ALTER TABLE public.subject_tests ADD CONSTRAINT subject_tests_risk_level_check
      CHECK (risk_level IN ('low','medium','high'))$u$;
  END IF;
END $$$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- 11. Global catalog subject names -> English (names only, no descriptions) ---
DO $guard$
DECLARE
  v_step INT := 576;
  v_snip TEXT := 'DO $$ BEGIN IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = ''public'' AND table_name = ''subjects';
BEGIN
  EXECUTE $AETHER$DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns
             WHERE table_schema = 'public' AND table_name = 'subjects' AND column_name = 'slug')
     AND EXISTS (SELECT 1 FROM information_schema.columns
             WHERE table_schema = 'public' AND table_name = 'subjects' AND column_name = 'name') THEN
    EXECUTE $u$UPDATE public.subjects SET name = CASE slug
      WHEN 'nederlands' THEN 'Dutch' WHEN 'engels' THEN 'English'
      WHEN 'frans' THEN 'French' WHEN 'duits' THEN 'German'
      WHEN 'spaans' THEN 'Spanish' WHEN 'wiskunde-a' THEN 'Mathematics A'
      WHEN 'wiskunde-b' THEN 'Mathematics B' WHEN 'wiskunde-c' THEN 'Mathematics C'
      WHEN 'wiskunde-d' THEN 'Mathematics D' WHEN 'natuurkunde' THEN 'Physics'
      WHEN 'scheikunde' THEN 'Chemistry' WHEN 'biologie' THEN 'Biology'
      WHEN 'geschiedenis' THEN 'History' WHEN 'economie' THEN 'Economics'
      WHEN 'aardrijkskunde' THEN 'Geography' WHEN 'informatica' THEN 'Computer Science'
      WHEN 'filosofie' THEN 'Philosophy' WHEN 'kunst-algemeen' THEN 'General Art'
      ELSE name END
    WHERE user_id IS NULL$u$;
  END IF;
END $$$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Drop the unused teacher column from subjects (subject names only, no teacher data)
DO $guard$
DECLARE
  v_step INT := 577;
  v_snip TEXT := 'ALTER TABLE IF EXISTS public.subjects DROP COLUMN IF EXISTS teacher';
BEGIN
  EXECUTE $AETHER$ALTER TABLE IF EXISTS public.subjects DROP COLUMN IF EXISTS teacher$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ================================================================
-- SOURCE: supabase/migrations/037_cloud_sync_and_admin.sql
-- ================================================================
-- ============================================================================
-- Migration 037: Cloud sync + admin settings + analytics beacon policy
-- Prepares user data for Vercel serverless (no writable filesystem, cross-device)
-- ============================================================================

-- ─── Admin key-value store ──────────────────────────────────────────────────
-- Replaces public/admin-*.json file writes (read-only FS on Vercel).
-- Access is service-role only (no RLS policies = denied for anon/auth clients).
DO $guard$
DECLARE
  v_step INT := 578;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS public.admin_settings ( key TEXT PRIMARY KEY, data JSONB NOT NULL DEFAULT ''{}''::jsonb, update';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS public.admin_settings (
  key TEXT PRIMARY KEY,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 579;
  v_snip TEXT := 'ALTER TABLE public.admin_settings ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.admin_settings ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;


-- Intentionally no policies: only the service role (which bypasses RLS) may
-- read/write admin settings.

-- ─── Book engagement (bookmarks + reading progress, keyed by book slug) ─────
-- user_book_progress/user_saved_books FK to public.books (UUID rows) which the
-- JSON-file book catalog does not populate, so engagement is tracked by slug.
DO $guard$
DECLARE
  v_step INT := 580;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS public.user_book_engagement ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), user_id UUID NO';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS public.user_book_engagement (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  book_slug TEXT NOT NULL,
  is_bookmarked BOOLEAN NOT NULL DEFAULT FALSE,
  is_completed BOOLEAN NOT NULL DEFAULT FALSE,
  progress_percent INTEGER NOT NULL DEFAULT 0,
  last_position INTEGER NOT NULL DEFAULT 0,
  selected_language TEXT,
  selected_format TEXT,
  last_opened_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, book_slug)
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 581;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_user_book_engagement_user ON public.user_book_engagement(user_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_user_book_engagement_user
  ON public.user_book_engagement(user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 582;
  v_snip TEXT := 'ALTER TABLE public.user_book_engagement ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.user_book_engagement ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 583;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users manage own book engagement" ON public.user_book_engagement';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users manage own book engagement" ON public.user_book_engagement$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 584;
  v_snip TEXT := 'CREATE POLICY "Users manage own book engagement" ON public.user_book_engagement FOR ALL USING (auth.uid() = user_id) WIT';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users manage own book engagement" ON public.user_book_engagement FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ─── Homework items (replaces aether_homework localStorage) ─────────────────
DO $guard$
DECLARE
  v_step INT := 585;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS public.homework_items ( id TEXT PRIMARY KEY, -- client-generated id (keeps localStorage compa';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS public.homework_items (
  id TEXT PRIMARY KEY,               -- client-generated id (keeps localStorage compat)
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  subject TEXT,
  due_date TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'pending',
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 586;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_homework_items_user ON public.homework_items(user_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_homework_items_user ON public.homework_items(user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 587;
  v_snip TEXT := 'ALTER TABLE public.homework_items ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.homework_items ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 588;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users manage own homework" ON public.homework_items';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users manage own homework" ON public.homework_items$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 589;
  v_snip TEXT := 'CREATE POLICY "Users manage own homework" ON public.homework_items FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users manage own homework" ON public.homework_items FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ─── Lesson notes (replaces aether_lesson_notes localStorage) ───────────────
DO $guard$
DECLARE
  v_step INT := 590;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS public.lesson_notes ( id TEXT PRIMARY KEY, user_id UUID NOT NULL REFERENCES auth.users(id) ON';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS public.lesson_notes (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT,
  content TEXT NOT NULL DEFAULT '',
  subject TEXT,
  chapter_id TEXT,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 591;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_lesson_notes_user ON public.lesson_notes(user_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_lesson_notes_user ON public.lesson_notes(user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 592;
  v_snip TEXT := 'ALTER TABLE public.lesson_notes ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.lesson_notes ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 593;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users manage own lesson notes" ON public.lesson_notes';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users manage own lesson notes" ON public.lesson_notes$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 594;
  v_snip TEXT := 'CREATE POLICY "Users manage own lesson notes" ON public.lesson_notes FOR ALL USING (auth.uid() = user_id) WITH CHECK (au';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users manage own lesson notes" ON public.lesson_notes FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ─── Analytics beacon ──────────────────────────────────────────────────────
-- No new policy needed: migration 001 already allows anonymous inserts where
-- user_id IS NULL ("Users can insert own analytics"-style policy covers
-- user_id NULL OR auth.uid() = user_id). The beacon route sends user_id NULL
-- and carries the anonymous id inside event_data.

-- ================================================================
-- SOURCE: supabase/migrations/038_fix_artisan_queue_schema.sql
-- ================================================================
-- ============================================================================
-- Fix artisan_queue schema to match what the app + artisan-daemon expect
--
-- Earlier migrations left the live table in an inconsistent state:
--   * status may be the artisan_status ENUM ('pending','processing',
--     'completed','failed') which lacks 'downloaded' and cannot store
--     arbitrary values
--   * error_message / retry_count columns may be missing
--   * DROP/CREATE cycles removed the table from the supabase_realtime
--     publication, breaking live status updates in the UI
--
-- This migration normalizes everything idempotently.
-- ============================================================================

-- 1. Convert status to TEXT so all statuses are allowed ---------------
DO $guard$
DECLARE
  v_step INT := 595;
  v_snip TEXT := 'ALTER TABLE public.artisan_queue ALTER COLUMN status DROP DEFAULT';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.artisan_queue ALTER COLUMN status DROP DEFAULT$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 596;
  v_snip TEXT := 'ALTER TABLE public.artisan_queue ALTER COLUMN status TYPE TEXT';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.artisan_queue ALTER COLUMN status TYPE TEXT$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 597;
  v_snip TEXT := 'ALTER TABLE public.artisan_queue ALTER COLUMN status SET DEFAULT ''pending''';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.artisan_queue ALTER COLUMN status SET DEFAULT 'pending'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 598;
  v_snip TEXT := 'DO $$ BEGIN IF NOT EXISTS ( SELECT 1 FROM pg_constraint WHERE conname = ''artisan_queue_status_check'' AND conrelid = ''pub';
BEGIN
  EXECUTE $AETHER$DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'artisan_queue_status_check'
      AND conrelid = 'public.artisan_queue'::regclass
  ) THEN
    ALTER TABLE public.artisan_queue
      ADD CONSTRAINT artisan_queue_status_check
      CHECK (status IN ('pending', 'downloaded', 'processing', 'completed', 'failed'));
  END IF;
END $$$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- 2. Ensure all columns the daemon/UI rely on exist --------------------
DO $guard$
DECLARE
  v_step INT := 599;
  v_snip TEXT := 'ALTER TABLE public.artisan_queue ADD COLUMN IF NOT EXISTS error_message TEXT';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.artisan_queue ADD COLUMN IF NOT EXISTS error_message TEXT$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 600;
  v_snip TEXT := 'ALTER TABLE public.artisan_queue ADD COLUMN IF NOT EXISTS retry_count INTEGER DEFAULT 0';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.artisan_queue ADD COLUMN IF NOT EXISTS retry_count INTEGER DEFAULT 0$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 601;
  v_snip TEXT := 'ALTER TABLE public.artisan_queue ADD COLUMN IF NOT EXISTS card_count INTEGER DEFAULT 0';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.artisan_queue ADD COLUMN IF NOT EXISTS card_count INTEGER DEFAULT 0$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 602;
  v_snip TEXT := 'ALTER TABLE public.artisan_queue ADD COLUMN IF NOT EXISTS claimed_at TIMESTAMPTZ';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.artisan_queue ADD COLUMN IF NOT EXISTS claimed_at TIMESTAMPTZ$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 603;
  v_snip TEXT := 'ALTER TABLE public.artisan_queue ADD COLUMN IF NOT EXISTS claimed_by TEXT';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.artisan_queue ADD COLUMN IF NOT EXISTS claimed_by TEXT$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- 3. Re-publish for Supabase Realtime (lost when the table was recreated)
-- Wrapped in an exception handler: if the role lacks permission on the
-- publication, the migration still succeeds and polling keeps the daemon
-- working (Realtime is a latency optimization, not a requirement).
DO $guard$
DECLARE
  v_step INT := 604;
  v_snip TEXT := 'DO $$ BEGIN IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = ''supabase_realtime'') AND NOT EXISTS ( SELECT 1 FROM ';
BEGIN
  EXECUTE $AETHER$DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')
     AND NOT EXISTS (
       SELECT 1 FROM pg_publication_tables
       WHERE pubname = 'supabase_realtime'
         AND schemaname = 'public'
         AND tablename = 'artisan_queue'
     )
  THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.artisan_queue;
  END IF;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'Could not add artisan_queue to supabase_realtime publication: %. Realtime updates will not fire; enable Realtime for the table manually in the dashboard if needed.', SQLERRM;
END $$$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ================================================================
-- SOURCE: supabase/migrations/039_reconcile_missing_tables.sql
-- ================================================================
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
DO $guard$
DECLARE
  v_step INT := 605;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS public.groups ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), name TEXT NOT NULL, descripti';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS public.groups (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT,
  is_public BOOLEAN NOT NULL DEFAULT FALSE,
  created_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 606;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_groups_created_by ON public.groups(created_by)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_groups_created_by ON public.groups(created_by)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 607;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_groups_public ON public.groups(is_public) WHERE is_public';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_groups_public ON public.groups(is_public) WHERE is_public$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 608;
  v_snip TEXT := 'ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 609;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can view own and public groups" ON public.groups';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can view own and public groups" ON public.groups$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 610;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can view own and public groups" ON public.groups';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can view own and public groups" ON public.groups$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 611;
  v_snip TEXT := 'CREATE POLICY "Users can view own and public groups" ON public.groups FOR SELECT USING (auth.uid() = created_by OR is_pu';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can view own and public groups" ON public.groups FOR SELECT
  USING (auth.uid() = created_by OR is_public = TRUE)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 612;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can insert own groups" ON public.groups';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can insert own groups" ON public.groups$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 613;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can insert own groups" ON public.groups';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can insert own groups" ON public.groups$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 614;
  v_snip TEXT := 'CREATE POLICY "Users can insert own groups" ON public.groups FOR INSERT WITH CHECK (auth.uid() = created_by)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can insert own groups" ON public.groups FOR INSERT
  WITH CHECK (auth.uid() = created_by)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 615;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can update own groups" ON public.groups';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can update own groups" ON public.groups$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 616;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can update own groups" ON public.groups';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can update own groups" ON public.groups$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 617;
  v_snip TEXT := 'CREATE POLICY "Users can update own groups" ON public.groups FOR UPDATE USING (auth.uid() = created_by) WITH CHECK (auth';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can update own groups" ON public.groups FOR UPDATE
  USING (auth.uid() = created_by)
  WITH CHECK (auth.uid() = created_by)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 618;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can delete own groups" ON public.groups';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can delete own groups" ON public.groups$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 619;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can delete own groups" ON public.groups';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can delete own groups" ON public.groups$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 620;
  v_snip TEXT := 'CREATE POLICY "Users can delete own groups" ON public.groups FOR DELETE USING (auth.uid() = created_by)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can delete own groups" ON public.groups FOR DELETE
  USING (auth.uid() = created_by)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ─── canvas_boards (app/canvas/page.tsx) ───────────────────────────────────
-- Columns used: user_id, name, layout (jsonb {nodes, edges}), created_at, updated_at
DO $guard$
DECLARE
  v_step INT := 621;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS public.canvas_boards ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), user_id UUID NOT NULL ';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS public.canvas_boards (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL DEFAULT 'My Canvas',
  layout JSONB NOT NULL DEFAULT '{"nodes":[],"edges":[]}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 622;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_canvas_boards_user ON public.canvas_boards(user_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_canvas_boards_user ON public.canvas_boards(user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 623;
  v_snip TEXT := 'ALTER TABLE public.canvas_boards ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.canvas_boards ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 624;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users manage own canvases" ON public.canvas_boards';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users manage own canvases" ON public.canvas_boards$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 625;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users manage own canvases" ON public.canvas_boards';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users manage own canvases" ON public.canvas_boards$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 626;
  v_snip TEXT := 'CREATE POLICY "Users manage own canvases" ON public.canvas_boards FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users manage own canvases" ON public.canvas_boards FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ─── user_profiles (app/accessibility/page.tsx) ────────────────────────────
-- Columns used: user_id (PK, upsert onConflict), dyslexia_friendly_font,
-- high_contrast_mode, read_aloud_on_hover, text_complexity
-- NOTE: overlaps conceptually with public.users.preferences — flagged in
-- docs/DB_RECONCILIATION.md; verify which is canonical before launch.
DO $guard$
DECLARE
  v_step INT := 627;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS public.user_profiles ( user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE, ';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS public.user_profiles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  dyslexia_friendly_font BOOLEAN NOT NULL DEFAULT FALSE,
  high_contrast_mode BOOLEAN NOT NULL DEFAULT FALSE,
  read_aloud_on_hover BOOLEAN NOT NULL DEFAULT FALSE,
  text_complexity TEXT NOT NULL DEFAULT 'standard',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 628;
  v_snip TEXT := 'ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 629;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users manage own profile" ON public.user_profiles';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users manage own profile" ON public.user_profiles$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 630;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users manage own profile" ON public.user_profiles';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users manage own profile" ON public.user_profiles$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 631;
  v_snip TEXT := 'CREATE POLICY "Users manage own profile" ON public.user_profiles FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.u';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users manage own profile" ON public.user_profiles FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ─── study_set_progress (app/api/progress/route.ts) ────────────────────────
-- Columns used: study_set_id, user_id, progress (jsonb), updated_at
-- Route uses service role + Bearer token auth, but RLS is still enabled for
-- defense in depth.
DO $guard$
DECLARE
  v_step INT := 632;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS public.study_set_progress ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), study_set_id UUID';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS public.study_set_progress (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  study_set_id UUID NOT NULL REFERENCES public.study_sets(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  progress JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (study_set_id, user_id)
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 633;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_study_set_progress_user ON public.study_set_progress(user_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_study_set_progress_user
  ON public.study_set_progress(user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 634;
  v_snip TEXT := 'ALTER TABLE public.study_set_progress ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.study_set_progress ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 635;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users manage own study set progress" ON public.study_set_progress';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users manage own study set progress" ON public.study_set_progress$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 636;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users manage own study set progress" ON public.study_set_progress';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users manage own study set progress" ON public.study_set_progress$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 637;
  v_snip TEXT := 'CREATE POLICY "Users manage own study set progress" ON public.study_set_progress FOR ALL USING (auth.uid() = user_id) WI';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users manage own study set progress" ON public.study_set_progress FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ─── subject_analytics (lib/queries/subjects.ts) ───────────────────────────
-- Code does select('*') with eq(user_id)/eq(subject_id) and order('name').
-- Column set is a best-effort superset — VERIFY against live DB / product
-- requirements before relying on analytics values.
DO $guard$
DECLARE
  v_step INT := 638;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS public.subject_analytics ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), user_id UUID NOT N';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS public.subject_analytics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  subject_id UUID REFERENCES public.subjects(id) ON DELETE CASCADE,
  name TEXT,
  metrics JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- On the live DB subject_analytics already exists as a VIEW, so indexes,
-- RLS and policies cannot be applied. Only apply them when it is a table.
DO $guard$
DECLARE
  v_step INT := 639;
  v_snip TEXT := 'DO $$ BEGIN IF EXISTS ( SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = ''public';
BEGIN
  EXECUTE $AETHER$DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname = 'subject_analytics' AND c.relkind = 'r'
  ) THEN
    EXECUTE 'CREATE INDEX IF NOT EXISTS idx_subject_analytics_user ON public.subject_analytics(user_id)';
    EXECUTE 'CREATE INDEX IF NOT EXISTS idx_subject_analytics_subject ON public.subject_analytics(subject_id)';
    EXECUTE 'ALTER TABLE public.subject_analytics ENABLE ROW LEVEL SECURITY';
    EXECUTE 'DROP POLICY IF EXISTS "Users manage own subject analytics" ON public.subject_analytics';
    EXECUTE 'CREATE POLICY "Users manage own subject analytics" ON public.subject_analytics FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id)';
  END IF;
END $$$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ─── decks + cards (admin/artisan deliver, lib/learning-sets legacy sync) ──
-- Three divergent call sites exist (see docs/DB_RECONCILIATION.md):
--   * app/admin/artisan/page.tsx : decks(user_id,name,description),
--     cards(deck_id,front,back,source_text)
--   * lib/learning-sets.ts      : decks(name,description,created_at),
--     cards(deck_id,question,answer)
--   * artisan-daemon/deliverer.ts writes study_sets/flashcards instead
-- This creates a SUPERSET so all current writers keep working; consolidating
-- onto study_sets/flashcards is tracked as follow-up work.
DO $guard$
DECLARE
  v_step INT := 640;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS public.decks ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), user_id UUID REFERENCES auth.u';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS public.decks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 641;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_decks_user ON public.decks(user_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_decks_user ON public.decks(user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 642;
  v_snip TEXT := 'ALTER TABLE public.decks ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.decks ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 643;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users manage own decks" ON public.decks';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users manage own decks" ON public.decks$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 644;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users manage own decks" ON public.decks';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users manage own decks" ON public.decks$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 645;
  v_snip TEXT := 'CREATE POLICY "Users manage own decks" ON public.decks FOR ALL USING (user_id IS NULL OR auth.uid() = user_id) WITH CHEC';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users manage own decks" ON public.decks FOR ALL
  USING (user_id IS NULL OR auth.uid() = user_id)
  WITH CHECK (user_id IS NULL OR auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 646;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS public.cards ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), deck_id UUID NOT NULL REFERENC';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS public.cards (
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
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 647;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_cards_deck ON public.cards(deck_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_cards_deck ON public.cards(deck_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 648;
  v_snip TEXT := 'ALTER TABLE public.cards ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.cards ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- Access mirrors the parent deck's ownership.
DO $guard$
DECLARE
  v_step INT := 649;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users manage cards in own decks" ON public.cards';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users manage cards in own decks" ON public.cards$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 650;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users manage cards in own decks" ON public.cards';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users manage cards in own decks" ON public.cards$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 651;
  v_snip TEXT := 'CREATE POLICY "Users manage cards in own decks" ON public.cards FOR ALL USING ( EXISTS ( SELECT 1 FROM public.decks d WH';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users manage cards in own decks" ON public.cards FOR ALL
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
  )$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ─── lessons (app/admin/lessons, app/api/admin/lessons) ────────────────────
-- Admin-curated global content. Columns used: title, description, subject,
-- chapter, content (jsonb).
-- WRITES: no user policies → only the service role can write (same pattern
-- as admin_settings in migration 037). The admin pages currently use the
-- browser client, so writes will be denied until they are rewired to
-- service-role API routes — flagged in docs/DB_RECONCILIATION.md.
DO $guard$
DECLARE
  v_step INT := 652;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS public.lessons ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), title TEXT NOT NULL, descrip';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS public.lessons (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  description TEXT,
  subject TEXT,
  chapter TEXT,
  content JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 653;
  v_snip TEXT := 'ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 654;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Authenticated users can read lessons" ON public.lessons';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Authenticated users can read lessons" ON public.lessons$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 655;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Authenticated users can read lessons" ON public.lessons';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Authenticated users can read lessons" ON public.lessons$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 656;
  v_snip TEXT := 'CREATE POLICY "Authenticated users can read lessons" ON public.lessons FOR SELECT TO authenticated USING (true)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Authenticated users can read lessons" ON public.lessons FOR SELECT
  TO authenticated
  USING (true)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;


-- Intentionally no INSERT/UPDATE/DELETE policies: service-role only.

-- ─── leerset_pages (app/admin/leerset-pages) ───────────────────────────────
-- Admin-curated pages. Columns used: title, description, content (jsonb),
-- button_config (jsonb), created_at, updated_at. Same write restriction as
-- lessons — see note above.
DO $guard$
DECLARE
  v_step INT := 657;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS public.leerset_pages ( id UUID PRIMARY KEY DEFAULT uuid_generate_v4(), title TEXT NOT NULL, d';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS public.leerset_pages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title TEXT NOT NULL,
  description TEXT,
  content JSONB NOT NULL DEFAULT '{}'::jsonb,
  button_config JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 658;
  v_snip TEXT := 'ALTER TABLE public.leerset_pages ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.leerset_pages ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 659;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Authenticated users can read leerset pages" ON public.leerset_pages';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Authenticated users can read leerset pages" ON public.leerset_pages$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 660;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Authenticated users can read leerset pages" ON public.leerset_pages';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Authenticated users can read leerset pages" ON public.leerset_pages$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 661;
  v_snip TEXT := 'CREATE POLICY "Authenticated users can read leerset pages" ON public.leerset_pages FOR SELECT TO authenticated USING (tr';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Authenticated users can read leerset pages" ON public.leerset_pages FOR SELECT
  TO authenticated
  USING (true)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;


-- Intentionally no INSERT/UPDATE/DELETE policies: service-role only.

-- ================================================================
-- SOURCE: supabase/migrations/041_planner_task_extras.sql
-- ================================================================
-- ============================================================================
-- Migration 041: Planner extras on public.tasks
--
-- The /planner kanban UI stores two fields that have no column in tasks:
-- estimate (free text, e.g. "45 min") and tags. Add them so cloud sync
-- does not drop data. planner_subtasks (016) targets workspace_items and is
-- unrelated to this table.
-- ============================================================================

DO $guard$
DECLARE
  v_step INT := 662;
  v_snip TEXT := 'ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS estimate TEXT, ADD COLUMN IF NOT EXISTS tags TEXT';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.tasks
  ADD COLUMN IF NOT EXISTS estimate TEXT,
  ADD COLUMN IF NOT EXISTS tags TEXT$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ================================================================
-- SOURCE: supabase/migrations/042_agenda_events.sql
-- ================================================================
-- ============================================================================
-- Migration 042: agenda_events (replaces aether_agenda_events localStorage)
--
-- The /agenda page stores rich personal events (recurrence, color, allDay,
-- start/end timestamps) that do not fit calendar_events' schema, so it gets
-- its own table following the homework_items/lesson_notes pattern: TEXT id
-- (client-generated, keeps localStorage ids working), full payload in data.
-- ============================================================================

DO $guard$
DECLARE
  v_step INT := 663;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS public.agenda_events ( id TEXT PRIMARY KEY, user_id UUID NOT NULL REFERENCES auth.users(id) O';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS public.agenda_events (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  event_type TEXT,
  start_date TIMESTAMPTZ,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 664;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_agenda_events_user ON public.agenda_events(user_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_agenda_events_user ON public.agenda_events(user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 665;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_agenda_events_start ON public.agenda_events(start_date)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_agenda_events_start ON public.agenda_events(start_date)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 666;
  v_snip TEXT := 'ALTER TABLE public.agenda_events ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.agenda_events ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 667;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users manage own agenda events" ON public.agenda_events';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users manage own agenda events" ON public.agenda_events$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 668;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users manage own agenda events" ON public.agenda_events';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users manage own agenda events" ON public.agenda_events$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 669;
  v_snip TEXT := 'CREATE POLICY "Users manage own agenda events" ON public.agenda_events FOR ALL USING (auth.uid() = user_id) WITH CHECK (';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users manage own agenda events" ON public.agenda_events FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ================================================================
-- SOURCE: supabase/migrations/043_test_items.sql
-- ================================================================
-- ============================================================================
-- Migration 043: test_items (replaces aether_tests + aether_study_plans)
--
-- /test-planning stores upcoming tests (subject, date, type, required grade,
-- completion) plus a generated 1:1 study plan. The plan is embedded in data
-- because it is never edited independently of its test.
-- Follows the homework_items pattern: TEXT id (client-generated
-- 'test_<timestamp>' ids sync as-is), full payload in data JSONB.
-- ============================================================================

DO $guard$
DECLARE
  v_step INT := 670;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS public.test_items ( id TEXT PRIMARY KEY, user_id UUID NOT NULL REFERENCES auth.users(id) ON D';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS public.test_items (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  test_date DATE,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 671;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_test_items_user ON public.test_items(user_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_test_items_user ON public.test_items(user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 672;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_test_items_date ON public.test_items(test_date)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_test_items_date ON public.test_items(test_date)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 673;
  v_snip TEXT := 'ALTER TABLE public.test_items ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.test_items ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 674;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users manage own test items" ON public.test_items';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users manage own test items" ON public.test_items$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 675;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users manage own test items" ON public.test_items';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users manage own test items" ON public.test_items$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 676;
  v_snip TEXT := 'CREATE POLICY "Users manage own test items" ON public.test_items FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.u';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users manage own test items" ON public.test_items FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ================================================================
-- SOURCE: supabase/migrations/044_error_entries.sql
-- ================================================================
-- ============================================================================
-- Migration 044: error_entries (replaces aether_foutenlogboek localStorage)
--
-- /error-log is a user-curated mistake journal (question, answers, cause,
-- rule, review status). Distinct from error_log, which is auto-written quiz
-- telemetry. TEXT id — 'fout_<ts>' fallback ids sync as-is.
-- ============================================================================

DO $guard$
DECLARE
  v_step INT := 677;
  v_snip TEXT := 'CREATE TABLE IF NOT EXISTS public.error_entries ( id TEXT PRIMARY KEY, user_id UUID NOT NULL REFERENCES auth.users(id) O';
BEGIN
  EXECUTE $AETHER$CREATE TABLE IF NOT EXISTS public.error_entries (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT,
  status TEXT,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 678;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_error_entries_user ON public.error_entries(user_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_error_entries_user ON public.error_entries(user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 679;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_error_entries_status ON public.error_entries(status)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_error_entries_status ON public.error_entries(status)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 680;
  v_snip TEXT := 'ALTER TABLE public.error_entries ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.error_entries ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 681;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users manage own error entries" ON public.error_entries';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users manage own error entries" ON public.error_entries$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 682;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users manage own error entries" ON public.error_entries';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users manage own error entries" ON public.error_entries$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 683;
  v_snip TEXT := 'CREATE POLICY "Users manage own error entries" ON public.error_entries FOR ALL USING (auth.uid() = user_id) WITH CHECK (';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users manage own error entries" ON public.error_entries FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ================================================================
-- SOURCE: supabase/migrations/045_unify_study_sets.sql
-- ================================================================
-- ============================================================================
-- Migration 045: Unify study sets — decks/cards -> study_sets/flashcards
--
-- Canonical model (user decision): a STUDY SET consists of FLASHCARDS.
-- study_sets/flashcards were already the schema used by StudySetEditorView
-- (/study-sets/create|edit) and the /study player; decks/cards were the
-- parallel schema used by lib/learning-sets.ts. This migration copies all
-- existing decks/cards rows into the canonical tables. Ids are preserved so
-- cards.deck_id maps 1:1 to flashcards.study_set_id.
--
-- decks.user_id IS NULL rows are SKIPPED: study_sets.user_id is NOT NULL
-- (those decks were public/seed rows; they remain in decks/cards untouched).
-- decks/cards tables are intentionally NOT dropped — code stops reading them
-- in the same change; drop is a separate later decision.
--
-- Run AFTER checking for id collisions (study_sets.id / flashcards.id are
-- independent uuid spaces; ON CONFLICT DO NOTHING makes re-runs safe).
-- ============================================================================

-- ─── decks -> study_sets ────────────────────────────────────────────────────
DO $guard$
DECLARE
  v_step INT := 684;
  v_snip TEXT := 'INSERT INTO public.study_sets ( id, user_id, subject_id, title, description, slug, content_json, is_public, created_at, ';
BEGIN
  EXECUTE $AETHER$INSERT INTO public.study_sets (
  id, user_id, subject_id, title, description, slug,
  content_json, is_public, created_at, updated_at
)
SELECT
  d.id,
  d.user_id,
  NULL,
  d.name,
  d.description,
  'deck-' || d.id::text,          -- deterministic, unique per user
  jsonb_build_object('migrated_from', 'decks', 'original_name', d.name),
  FALSE,
  d.created_at,
  d.updated_at
FROM public.decks d
WHERE d.user_id IS NOT NULL
ON CONFLICT (id) DO NOTHING$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ─── cards -> flashcards ────────────────────────────────────────────────────
-- question/answer fall back to front/back (the divergent writers used both).
-- Rows with neither question nor front are skipped (flashcards.question is
-- NOT NULL). number defaults to '' (NOT NULL). order_index backfilled by
-- row order within each deck when missing.
DO $guard$
DECLARE
  v_step INT := 685;
  v_snip TEXT := 'INSERT INTO public.flashcards ( id, study_set_id, question, answer, number, difficulty, order_index, metadata, created_a';
BEGIN
  EXECUTE $AETHER$INSERT INTO public.flashcards (
  id, study_set_id, question, answer, number, difficulty,
  order_index, metadata, created_at, updated_at
)
SELECT
  c.id,
  c.deck_id,
  COALESCE(NULLIF(c.question, ''), c.front, ''),
  COALESCE(NULLIF(c.answer, ''), c.back, ''),
  COALESCE(c.number, ''),
  NULL,
  COALESCE(
    c.order_index,
    ROW_NUMBER() OVER (PARTITION BY c.deck_id ORDER BY c.created_at, c.id)
  ),
  CASE WHEN c.source_text IS NOT NULL
       THEN jsonb_build_object('source_text', c.source_text)
       ELSE '{}'::jsonb END,
  c.created_at,
  c.created_at
FROM public.cards c
WHERE COALESCE(NULLIF(c.question, ''), c.front) IS NOT NULL
  AND EXISTS (SELECT 1 FROM public.study_sets s WHERE s.id = c.deck_id)
ON CONFLICT (id) DO NOTHING$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ================================================================
-- STORAGE BUCKETS — SKIPPED in SQL
-- The storage schema is not reachable from the SQL Editor on this
-- project. Create the 3 buckets manually instead:
--   Dashboard -> Storage -> New bucket:
--     avatars       (public)
--     artisan-inbox (private)
--     bronnen       (public)
-- ================================================================

-- ============================================================================
-- increment(): generic RPC used by lib/queries/studySets.ts
-- (increment_study_set_views) — referenced by code but defined nowhere.
-- Generic counter bump with identifier whitelist for safety.
-- ============================================================================
DO $guard$
DECLARE
  v_step INT := 686;
  v_snip TEXT := 'CREATE OR REPLACE FUNCTION public.increment( table_name text, row_id uuid, column_name text ) RETURNS void LANGUAGE plpg';
BEGIN
  EXECUTE $AETHER$CREATE OR REPLACE FUNCTION public.increment(
  table_name text,
  row_id uuid,
  column_name text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Whitelist: only tables/columns the app actually increments
  IF table_name <> 'study_sets' OR column_name <> 'view_count' THEN
    RAISE EXCEPTION 'increment() not allowed for %.%', table_name, column_name;
  END IF;
  EXECUTE format('UPDATE public.%I SET %I = COALESCE(%I, 0) + 1 WHERE id = $1',
                 table_name, column_name, column_name)
  USING row_id;
END;
$$$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 687;
  v_snip TEXT := 'REVOKE ALL ON FUNCTION public.increment(text, uuid, text) FROM PUBLIC';
BEGIN
  EXECUTE $AETHER$REVOKE ALL ON FUNCTION public.increment(text, uuid, text) FROM PUBLIC$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 688;
  v_snip TEXT := 'GRANT EXECUTE ON FUNCTION public.increment(text, uuid, text) TO authenticated';
BEGIN
  EXECUTE $AETHER$GRANT EXECUTE ON FUNCTION public.increment(text, uuid, text) TO authenticated$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

-- ============================================================================
-- ERROR REPORT — run this SELECT after the script completes:
--   SELECT step, snippet, err FROM _catchup_errors
--   WHERE err NOT ILIKE '%already exists%' ORDER BY step;
-- (0 rows = everything applied cleanly; 'already exists' noise is hidden)
-- ============================================================================
SELECT step, snippet, err FROM _catchup_errors
WHERE err NOT ILIKE '%already exists%'
ORDER BY step;

-- ============================================================================
-- MIGRATIONS 035/040/046-050 — appended to the catch-up script
-- (bronnen bucket + lockdown, official-content flag, clone_study_set fix,
--  group membership/leaderboards, bookmarked_at, user signup trigger)
-- ============================================================================
-- ================================================================
-- SOURCE: supabase/migrations/035_bronnen_bucket.sql
-- ================================================================
DO $guard$
DECLARE
  v_step INT := 689;
  v_snip TEXT := '-- Create bronnen storage bucket for subject resource files (PDFs, videos, etc.) -- Public bucket: files are downloadable/previewable by anyone with the link --';
BEGIN
  EXECUTE $AETHER$-- Create bronnen storage bucket for subject resource files (PDFs, videos, etc.)
-- Public bucket: files are downloadable/previewable by anyone with the link
--
-- NOTE: storage.objects is managed by Supabase and already has RLS enabled,
-- so no ALTER TABLE is needed (it fails with "must be owner of table objects").

INSERT INTO storage.buckets (id, name, public)
VALUES ('bronnen', 'bronnen', true)
ON CONFLICT (id) DO NOTHING$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 690;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Public read bronnen" ON storage.objects';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Public read bronnen" ON storage.objects$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;
DO $guard$
DECLARE
  v_step INT := 691;
  v_snip TEXT := '-- Anyone can read/list public bronnen files CREATE POLICY "Public read bronnen" ON storage.objects FOR SELECT USING (bucket_id = ''bronnen'')';
BEGIN
  EXECUTE $AETHER$-- Anyone can read/list public bronnen files
CREATE POLICY "Public read bronnen"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'bronnen')$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 692;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Authenticated upload bronnen" ON storage.objects';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Authenticated upload bronnen" ON storage.objects$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;
DO $guard$
DECLARE
  v_step INT := 693;
  v_snip TEXT := '-- Authenticated users can upload/update/delete bronnen files CREATE POLICY "Authenticated upload bronnen" ON storage.objects FOR INSERT WITH CHECK (bucket_id =';
BEGIN
  EXECUTE $AETHER$-- Authenticated users can upload/update/delete bronnen files
CREATE POLICY "Authenticated upload bronnen"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'bronnen' AND auth.role() = 'authenticated')$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 694;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Authenticated update bronnen" ON storage.objects';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Authenticated update bronnen" ON storage.objects$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;
DO $guard$
DECLARE
  v_step INT := 695;
  v_snip TEXT := 'CREATE POLICY "Authenticated update bronnen" ON storage.objects FOR UPDATE USING (bucket_id = ''bronnen'' AND auth.role() = ''authenticated'')';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Authenticated update bronnen"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'bronnen' AND auth.role() = 'authenticated')$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 696;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Authenticated delete bronnen" ON storage.objects';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Authenticated delete bronnen" ON storage.objects$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;
DO $guard$
DECLARE
  v_step INT := 697;
  v_snip TEXT := 'CREATE POLICY "Authenticated delete bronnen" ON storage.objects FOR DELETE USING (bucket_id = ''bronnen'' AND auth.role() = ''authenticated'')';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Authenticated delete bronnen"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'bronnen' AND auth.role() = 'authenticated')$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

-- ================================================================
-- SOURCE: supabase/migrations/040_bronnen_bucket_lockdown.sql
-- ================================================================
DO $guard$
DECLARE
  v_step INT := 698;
  v_snip TEXT := '-- ============================================================================ -- Migration 040: Lock down ''bronnen'' bucket writes -- -- Migration 035 allowed ';
BEGIN
  EXECUTE $AETHER$-- ============================================================================
-- Migration 040: Lock down 'bronnen' bucket writes
--
-- Migration 035 allowed ANY authenticated user to INSERT/UPDATE/DELETE any
-- object in the public 'bronnen' bucket. Because object paths are
-- '{subjectId}/{file}' (no per-user ownership segment), one user could
-- overwrite or delete files uploaded for any subject.
--
-- Fix: remove all user-level write policies. Reads stay public (bucket is
-- public by design — BronntenPanel serves files via getPublicUrl).
-- Writes now go exclusively through the service role, i.e. the admin API
-- route app/api/admin/bronnen/route.ts which is guarded by the admin
-- session cookie (same pattern as admin_settings in migration 037).
-- ============================================================================

DROP POLICY IF EXISTS "Authenticated upload bronnen" ON storage.objects$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 699;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Authenticated update bronnen" ON storage.objects';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Authenticated update bronnen" ON storage.objects$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 700;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Authenticated delete bronnen" ON storage.objects';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Authenticated delete bronnen" ON storage.objects$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

-- ================================================================
-- SOURCE: supabase/migrations/046_official_content_flag.sql
-- ================================================================
DO $guard$
DECLARE
  v_step INT := 701;
  v_snip TEXT := '-- ============================================================================ -- Migration: Official content flag (Phase 03 — book packages) -- ==============';
BEGIN
  EXECUTE $AETHER$-- ============================================================================
-- Migration: Official content flag (Phase 03 — book packages)
-- ============================================================================
-- Marks admin-published/curated content (official book packages: summaries,
-- study sets, quizzes) so the app can distinguish it from community content.
-- Pricing/monetization is deferred — this is only a content-quality flag.
-- ============================================================================

ALTER TABLE public.study_sets
  ADD COLUMN IF NOT EXISTS is_official BOOLEAN NOT NULL DEFAULT FALSE$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 702;
  v_snip TEXT := 'ALTER TABLE public.books ADD COLUMN IF NOT EXISTS is_official BOOLEAN NOT NULL DEFAULT FALSE';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.books
  ADD COLUMN IF NOT EXISTS is_official BOOLEAN NOT NULL DEFAULT FALSE$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 703;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_study_sets_official ON public.study_sets(is_official) WHERE is_official';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_study_sets_official
  ON public.study_sets(is_official) WHERE is_official$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 704;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_books_official ON public.books(is_official) WHERE is_official';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_books_official
  ON public.books(is_official) WHERE is_official$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 705;
  v_snip TEXT := 'COMMENT ON COLUMN public.study_sets.is_official IS ''Admin-published official content (e.g. book package study sets)''';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.study_sets.is_official IS
  'Admin-published official content (e.g. book package study sets)'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 706;
  v_snip TEXT := 'COMMENT ON COLUMN public.books.is_official IS ''Admin-published official book in the catalog''';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.books.is_official IS
  'Admin-published official book in the catalog'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

-- ================================================================
-- SOURCE: supabase/migrations/047_fix_clone_study_set.sql
-- ================================================================
DO $guard$
DECLARE
  v_step INT := 707;
  v_snip TEXT := '-- ============================================================================ -- Migration: Fix clone_study_set() for the real flashcards schema -- ==========';
BEGIN
  EXECUTE $AETHER$-- ============================================================================
-- Migration: Fix clone_study_set() for the real flashcards schema
-- ============================================================================
-- The 005 version was written for the legacy decks/cards schema and breaks on
-- the live tables: flashcards has question/answer/number/order_index — there
-- is no front/back/position/source_text. It also never copied slug,
-- content_json or source_* metadata, and would violate the
-- UNIQUE(user_id, slug) constraint.
-- Callers must use parameter names: original_deck_id, new_user_id.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.clone_study_set(
  original_deck_id UUID,
  new_user_id UUID
)
RETURNS UUID AS $$
DECLARE
  original RECORD;
  new_set_id UUID;
  card RECORD;
  new_slug TEXT;
BEGIN
  SELECT * INTO original
  FROM public.study_sets
  WHERE id = original_deck_id AND is_public = TRUE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Study set not found or not public';
  END IF;

  new_slug := left(coalesce(original.slug, 'set') || '-copy', 60)
              || '-' || substr(gen_random_uuid()::text, 1, 8);

  INSERT INTO public.study_sets (
    user_id,
    subject_id,
    title,
    description,
    slug,
    content_json,
    is_public,
    source_type,
    source_book_id,
    source_chapters,
    source_language,
    cloned_from
  )
  VALUES (
    new_user_id,
    original.subject_id,
    left(original.title || ' (copy)', 255),
    original.description,
    new_slug,
    coalesce(original.content_json, '{}'::jsonb),
    FALSE,
    original.source_type,
    original.source_book_id,
    original.source_chapters,
    original.source_language,
    original_deck_id
  )
  RETURNING id INTO new_set_id;

  INSERT INTO public.flashcards (
    study_set_id,
    question,
    answer,
    number,
    difficulty,
    order_index,
    metadata
  )
  SELECT
    new_set_id,
    card.question,
    card.answer,
    card.number,
    card.difficulty,
    card.order_index,
    coalesce(card.metadata, '{}'::jsonb)
  FROM public.flashcards AS card
  WHERE card.study_set_id = original_deck_id;

  UPDATE public.study_sets
  SET clone_count = clone_count + 1
  WHERE id = original_deck_id;

  RETURN new_set_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

-- ================================================================
-- SOURCE: supabase/migrations/048_groups_members_leaderboard.sql
-- ================================================================
DO $guard$
DECLARE
  v_step INT := 708;
  v_snip TEXT := '-- 048: Group membership + leaderboards -- Adds real membership to groups, a member_count column, an opt-in public -- streak flag on users, and safe leaderboard';
BEGIN
  EXECUTE $AETHER$-- 048: Group membership + leaderboards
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
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 709;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_group_members_group ON public.group_members(group_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_group_members_group ON public.group_members(group_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 710;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_group_members_user ON public.group_members(user_id)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_group_members_user ON public.group_members(user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 711;
  v_snip TEXT := 'ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.group_members ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 712;
  v_snip TEXT := '-- Members can see membership of groups they belong to, plus public groups. DROP POLICY IF EXISTS "View group members" ON public.group_members';
BEGIN
  EXECUTE $AETHER$-- Members can see membership of groups they belong to, plus public groups.
DROP POLICY IF EXISTS "View group members" ON public.group_members$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 713;
  v_snip TEXT := 'DROP POLICY IF EXISTS "View group members" ON public.group_members';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "View group members" ON public.group_members$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;
DO $guard$
DECLARE
  v_step INT := 714;
  v_snip TEXT := 'CREATE POLICY "View group members" ON public.group_members FOR SELECT USING ( auth.uid() = user_id OR EXISTS ( SELECT 1 FROM public.groups g WHERE g.id = group_';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "View group members" ON public.group_members
  FOR SELECT USING (
    auth.uid() = user_id
    OR EXISTS (
      SELECT 1 FROM public.groups g
      WHERE g.id = group_members.group_id
        AND (g.is_public = TRUE OR g.created_by = auth.uid()
             OR EXISTS (SELECT 1 FROM public.group_members m
                        WHERE m.group_id = g.id AND m.user_id = auth.uid()))
    )
  )$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 715;
  v_snip TEXT := '-- Users can join groups (membership row for themselves only). DROP POLICY IF EXISTS "Join groups" ON public.group_members';
BEGIN
  EXECUTE $AETHER$-- Users can join groups (membership row for themselves only).
DROP POLICY IF EXISTS "Join groups" ON public.group_members$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 716;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Join groups" ON public.group_members';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Join groups" ON public.group_members$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;
DO $guard$
DECLARE
  v_step INT := 717;
  v_snip TEXT := 'CREATE POLICY "Join groups" ON public.group_members FOR INSERT WITH CHECK (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Join groups" ON public.group_members
  FOR INSERT WITH CHECK (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 718;
  v_snip TEXT := '-- Users can leave groups; owners can remove any member of their own group. DROP POLICY IF EXISTS "Leave or manage groups" ON public.group_members';
BEGIN
  EXECUTE $AETHER$-- Users can leave groups; owners can remove any member of their own group.
DROP POLICY IF EXISTS "Leave or manage groups" ON public.group_members$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 719;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Leave or manage groups" ON public.group_members';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Leave or manage groups" ON public.group_members$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;
DO $guard$
DECLARE
  v_step INT := 720;
  v_snip TEXT := 'CREATE POLICY "Leave or manage groups" ON public.group_members FOR DELETE USING ( auth.uid() = user_id OR EXISTS ( SELECT 1 FROM public.groups g WHERE g.id = gr';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Leave or manage groups" ON public.group_members
  FOR DELETE USING (
    auth.uid() = user_id
    OR EXISTS (
      SELECT 1 FROM public.groups g
      WHERE g.id = group_members.group_id AND g.created_by = auth.uid()
    )
  )$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 721;
  v_snip TEXT := '-- Auto-add creator as owner when a group is created. CREATE OR REPLACE FUNCTION public.add_group_owner() RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET ';
BEGIN
  EXECUTE $AETHER$-- Auto-add creator as owner when a group is created.
CREATE OR REPLACE FUNCTION public.add_group_owner()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.group_members (group_id, user_id, role)
  VALUES (NEW.id, NEW.created_by, 'owner')
  ON CONFLICT (group_id, user_id) DO NOTHING;
  RETURN NEW;
END $$$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 722;
  v_snip TEXT := 'DROP TRIGGER IF EXISTS trg_add_group_owner ON public.groups';
BEGIN
  EXECUTE $AETHER$DROP TRIGGER IF EXISTS trg_add_group_owner ON public.groups$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 723;
  v_snip TEXT := 'CREATE TRIGGER trg_add_group_owner AFTER INSERT ON public.groups FOR EACH ROW EXECUTE FUNCTION public.add_group_owner()';
BEGIN
  EXECUTE $AETHER$CREATE TRIGGER trg_add_group_owner
  AFTER INSERT ON public.groups
  FOR EACH ROW EXECUTE FUNCTION public.add_group_owner()$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 724;
  v_snip TEXT := '-- Backfill owners for existing groups. INSERT INTO public.group_members (group_id, user_id, role) SELECT id, created_by, ''owner'' FROM public.groups ON CONFLICT';
BEGIN
  EXECUTE $AETHER$-- Backfill owners for existing groups.
INSERT INTO public.group_members (group_id, user_id, role)
SELECT id, created_by, 'owner' FROM public.groups
ON CONFLICT (group_id, user_id) DO NOTHING$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 725;
  v_snip TEXT := '-- Denormalized member count kept in sync by trigger. ALTER TABLE public.groups ADD COLUMN IF NOT EXISTS member_count INTEGER NOT NULL DEFAULT 0';
BEGIN
  EXECUTE $AETHER$-- Denormalized member count kept in sync by trigger.
ALTER TABLE public.groups ADD COLUMN IF NOT EXISTS member_count INTEGER NOT NULL DEFAULT 0$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 726;
  v_snip TEXT := 'CREATE OR REPLACE FUNCTION public.sync_group_member_count() RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$ BEGIN IF TG_OP = ''I';
BEGIN
  EXECUTE $AETHER$CREATE OR REPLACE FUNCTION public.sync_group_member_count()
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
END $$$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 727;
  v_snip TEXT := 'DROP TRIGGER IF EXISTS trg_group_member_count ON public.group_members';
BEGIN
  EXECUTE $AETHER$DROP TRIGGER IF EXISTS trg_group_member_count ON public.group_members$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 728;
  v_snip TEXT := 'CREATE TRIGGER trg_group_member_count AFTER INSERT OR DELETE ON public.group_members FOR EACH ROW EXECUTE FUNCTION public.sync_group_member_count()';
BEGIN
  EXECUTE $AETHER$CREATE TRIGGER trg_group_member_count
  AFTER INSERT OR DELETE ON public.group_members
  FOR EACH ROW EXECUTE FUNCTION public.sync_group_member_count()$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 729;
  v_snip TEXT := 'UPDATE public.groups g SET member_count = ( SELECT COUNT(*) FROM public.group_members m WHERE m.group_id = g.id )';
BEGIN
  EXECUTE $AETHER$UPDATE public.groups g SET member_count = (
  SELECT COUNT(*) FROM public.group_members m WHERE m.group_id = g.id
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 730;
  v_snip TEXT := '-- ============================================================================ -- Leaderboard opt-in -- =======================================================';
BEGIN
  EXECUTE $AETHER$-- ============================================================================
-- Leaderboard opt-in
-- ============================================================================
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS show_on_leaderboard BOOLEAN NOT NULL DEFAULT FALSE$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 731;
  v_snip TEXT := 'COMMENT ON COLUMN public.users.show_on_leaderboard IS ''Opt-in: expose username/name/avatar/streaks on public leaderboards.''';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.users.show_on_leaderboard IS
  'Opt-in: expose username/name/avatar/streaks on public leaderboards.'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 732;
  v_snip TEXT := '-- Safe public leaderboard view: only opted-in users, explicit columns only. -- security_invoker=off (default definer) so it can read across RLS; the WHERE -- c';
BEGIN
  EXECUTE $AETHER$-- Safe public leaderboard view: only opted-in users, explicit columns only.
-- security_invoker=off (default definer) so it can read across RLS; the WHERE
-- clause is the privacy gate.
DROP VIEW IF EXISTS public.public_leaderboard$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 733;
  v_snip TEXT := 'CREATE VIEW public.public_leaderboard WITH (security_barrier = true) AS SELECT u.id, u.username, u.full_name, u.avatar_url, u.current_streak, u.longest_streak, ';
BEGIN
  EXECUTE $AETHER$CREATE VIEW public.public_leaderboard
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
  AND u.gamification_enabled = TRUE$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 734;
  v_snip TEXT := 'GRANT SELECT ON public.public_leaderboard TO authenticated, anon';
BEGIN
  EXECUTE $AETHER$GRANT SELECT ON public.public_leaderboard TO authenticated, anon$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 735;
  v_snip TEXT := '-- Per-group leaderboard: streaks of opted-in members of one group. CREATE OR REPLACE FUNCTION public.group_leaderboard(p_group_id UUID) RETURNS TABLE ( user_id';
BEGIN
  EXECUTE $AETHER$-- Per-group leaderboard: streaks of opted-in members of one group.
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
$$$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 736;
  v_snip TEXT := 'GRANT EXECUTE ON FUNCTION public.group_leaderboard(UUID) TO authenticated';
BEGIN
  EXECUTE $AETHER$GRANT EXECUTE ON FUNCTION public.group_leaderboard(UUID) TO authenticated$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 737;
  v_snip TEXT := '-- Member directory: usernames/avatars of members of a group the caller can see. -- Needed because public.users RLS only exposes your own row. CREATE OR REPLACE';
BEGIN
  EXECUTE $AETHER$-- Member directory: usernames/avatars of members of a group the caller can see.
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
$$$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 738;
  v_snip TEXT := 'GRANT EXECUTE ON FUNCTION public.group_member_directory(UUID) TO authenticated';
BEGIN
  EXECUTE $AETHER$GRANT EXECUTE ON FUNCTION public.group_member_directory(UUID) TO authenticated$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

-- ================================================================
-- SOURCE: supabase/migrations/049_bookmarked_at.sql
-- ================================================================
DO $guard$
DECLARE
  v_step INT := 739;
  v_snip TEXT := '-- Track when a book was bookmarked so "first saved book" is deterministic -- across devices (created_at reflects first engagement of any kind). ALTER TABLE pub';
BEGIN
  EXECUTE $AETHER$-- Track when a book was bookmarked so "first saved book" is deterministic
-- across devices (created_at reflects first engagement of any kind).
ALTER TABLE public.user_book_engagement
  ADD COLUMN IF NOT EXISTS bookmarked_at TIMESTAMPTZ$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 740;
  v_snip TEXT := '-- Backfill: rows currently bookmarked get their last update time as a best guess UPDATE public.user_book_engagement SET bookmarked_at = updated_at WHERE is_boo';
BEGIN
  EXECUTE $AETHER$-- Backfill: rows currently bookmarked get their last update time as a best guess
UPDATE public.user_book_engagement
  SET bookmarked_at = updated_at
  WHERE is_bookmarked = TRUE AND bookmarked_at IS NULL$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

-- ================================================================
-- SOURCE: supabase/migrations/050_user_signup_trigger.sql
-- ================================================================
DO $guard$
DECLARE
  v_step INT := 741;
  v_snip TEXT := '-- ============================================================================ -- Migration 050: user signup trigger + backfill -- -- public.handle_new_user() ';
BEGIN
  EXECUTE $AETHER$-- ============================================================================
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
$$ LANGUAGE plpgsql SECURITY DEFINER$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 742;
  v_snip TEXT := '-- 2. Trigger on auth.users (drop first so re-runs are clean) DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users';
BEGIN
  EXECUTE $AETHER$-- 2. Trigger on auth.users (drop first so re-runs are clean)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 743;
  v_snip TEXT := 'CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user()';
BEGIN
  EXECUTE $AETHER$CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user()$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 744;
  v_snip TEXT := '-- 3. Backfill: create profile rows for auth users that don''t have one. -- Usernames must be unique; if the natural username is taken, suffix the -- first 8 cha';
BEGIN
  EXECUTE $AETHER$-- 3. Backfill: create profile rows for auth users that don't have one.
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
ON CONFLICT DO NOTHING$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

-- ================================================================
-- SOURCE: supabase/migrations/051_gamification.sql
-- ================================================================
DO $guard$
DECLARE
  v_step INT := 745;
  v_snip TEXT := '-- Gamification v1 economy columns on public.users -- See docs/UNIVERSAL_APP_PLAN.md (Phase 4) -- Idempotent: safe to run multiple times. ALTER TABLE public.use';
BEGIN
  EXECUTE $AETHER$-- Gamification v1 economy columns on public.users
-- See docs/UNIVERSAL_APP_PLAN.md (Phase 4)
-- Idempotent: safe to run multiple times.

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS hearts integer NOT NULL DEFAULT 5,
  ADD COLUMN IF NOT EXISTS energy integer NOT NULL DEFAULT 100,
  ADD COLUMN IF NOT EXISTS last_energy_updated_at timestamptz,
  ADD COLUMN IF NOT EXISTS study_coins integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS xp integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS streak_days integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_study_date date$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 746;
  v_snip TEXT := '-- Backfill timestamps so lazy energy regen has a baseline UPDATE public.users SET last_energy_updated_at = now() WHERE last_energy_updated_at IS NULL';
BEGIN
  EXECUTE $AETHER$-- Backfill timestamps so lazy energy regen has a baseline
UPDATE public.users
SET last_energy_updated_at = now()
WHERE last_energy_updated_at IS NULL$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

-- ================================================================
-- SOURCE: supabase/migrations/052_study_set_visibility_progress.sql
-- ================================================================
DO $guard$
DECLARE
  v_step INT := 747;
  v_snip TEXT := '-- Migration 052: Study-set visibility + per-user FSRS progress hardening -- -- study_sets / flashcards RLS already exists (001/005) and is correct: -- SELECT →';
BEGIN
  EXECUTE $AETHER$-- Migration 052: Study-set visibility + per-user FSRS progress hardening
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
  ON public.study_set_progress(study_set_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 748;
  v_snip TEXT := '-- ─── 2. Reaffirm study_sets RLS (idempotent) ──────────────────────────────── ALTER TABLE public.study_sets ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$-- ─── 2. Reaffirm study_sets RLS (idempotent) ────────────────────────────────
ALTER TABLE public.study_sets ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 749;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can view own and public sets" ON public.study_sets';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can view own and public sets" ON public.study_sets$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 750;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can view own and public sets" ON public.study_sets';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can view own and public sets" ON public.study_sets$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;
DO $guard$
DECLARE
  v_step INT := 751;
  v_snip TEXT := 'CREATE POLICY "Users can view own and public sets" ON public.study_sets FOR SELECT USING (auth.uid() = user_id OR is_public = TRUE)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can view own and public sets"
  ON public.study_sets FOR SELECT
  USING (auth.uid() = user_id OR is_public = TRUE)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 752;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can insert own sets" ON public.study_sets';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can insert own sets" ON public.study_sets$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 753;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can insert own sets" ON public.study_sets';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can insert own sets" ON public.study_sets$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;
DO $guard$
DECLARE
  v_step INT := 754;
  v_snip TEXT := 'CREATE POLICY "Users can insert own sets" ON public.study_sets FOR INSERT WITH CHECK (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can insert own sets"
  ON public.study_sets FOR INSERT
  WITH CHECK (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 755;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can update own sets" ON public.study_sets';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can update own sets" ON public.study_sets$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 756;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can update own sets" ON public.study_sets';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can update own sets" ON public.study_sets$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;
DO $guard$
DECLARE
  v_step INT := 757;
  v_snip TEXT := 'CREATE POLICY "Users can update own sets" ON public.study_sets FOR UPDATE USING (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can update own sets"
  ON public.study_sets FOR UPDATE
  USING (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 758;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can delete own sets" ON public.study_sets';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can delete own sets" ON public.study_sets$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 759;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can delete own sets" ON public.study_sets';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can delete own sets" ON public.study_sets$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;
DO $guard$
DECLARE
  v_step INT := 760;
  v_snip TEXT := 'CREATE POLICY "Users can delete own sets" ON public.study_sets FOR DELETE USING (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can delete own sets"
  ON public.study_sets FOR DELETE
  USING (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 761;
  v_snip TEXT := '-- ─── 3. Reaffirm flashcards RLS (inherit visibility from parent set) ──────── ALTER TABLE public.flashcards ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$-- ─── 3. Reaffirm flashcards RLS (inherit visibility from parent set) ────────
ALTER TABLE public.flashcards ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 762;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can view flashcards from accessible sets" ON public.flashcards';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can view flashcards from accessible sets" ON public.flashcards$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 763;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can view flashcards from accessible sets" ON public.flashcards';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can view flashcards from accessible sets" ON public.flashcards$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;
DO $guard$
DECLARE
  v_step INT := 764;
  v_snip TEXT := 'CREATE POLICY "Users can view flashcards from accessible sets" ON public.flashcards FOR SELECT USING ( EXISTS ( SELECT 1 FROM public.study_sets WHERE study_sets';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can view flashcards from accessible sets"
  ON public.flashcards FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.study_sets
      WHERE study_sets.id = flashcards.study_set_id
        AND (study_sets.user_id = auth.uid() OR study_sets.is_public = TRUE)
    )
  )$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 765;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can manage flashcards in own sets" ON public.flashcards';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can manage flashcards in own sets" ON public.flashcards$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 766;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users can manage flashcards in own sets" ON public.flashcards';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users can manage flashcards in own sets" ON public.flashcards$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;
DO $guard$
DECLARE
  v_step INT := 767;
  v_snip TEXT := 'CREATE POLICY "Users can manage flashcards in own sets" ON public.flashcards FOR ALL USING ( EXISTS ( SELECT 1 FROM public.study_sets WHERE study_sets.id = flas';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users can manage flashcards in own sets"
  ON public.flashcards FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.study_sets
      WHERE study_sets.id = flashcards.study_set_id
        AND study_sets.user_id = auth.uid()
    )
  )$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 768;
  v_snip TEXT := '-- ─── 4. Reaffirm study_set_progress RLS (per-user rows only) ──────────────── ALTER TABLE public.study_set_progress ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$-- ─── 4. Reaffirm study_set_progress RLS (per-user rows only) ────────────────
ALTER TABLE public.study_set_progress ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 769;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users manage own study set progress" ON public.study_set_progress';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users manage own study set progress" ON public.study_set_progress$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 770;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users manage own study set progress" ON public.study_set_progress';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users manage own study set progress" ON public.study_set_progress$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;
DO $guard$
DECLARE
  v_step INT := 771;
  v_snip TEXT := 'CREATE POLICY "Users manage own study set progress" ON public.study_set_progress FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users manage own study set progress"
  ON public.study_set_progress FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 772;
  v_snip TEXT := '-- ─── 5. is_public must default to private ─────────────────────────────────── ALTER TABLE public.study_sets ALTER COLUMN is_public SET DEFAULT FALSE';
BEGIN
  EXECUTE $AETHER$-- ─── 5. is_public must default to private ───────────────────────────────────
ALTER TABLE public.study_sets
  ALTER COLUMN is_public SET DEFAULT FALSE$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

-- ================================================================
-- SOURCE: supabase/migrations/053_leaderboard_economy_columns.sql
-- ================================================================
DO $guard$
DECLARE
  v_step INT := 773;
  v_snip TEXT := '-- Migration 053: Align leaderboard columns with the gamification v1 economy -- -- Migration 015 created users.total_xp / current_streak / longest_streak and --';
BEGIN
  EXECUTE $AETHER$-- Migration 053: Align leaderboard columns with the gamification v1 economy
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
  ADD COLUMN IF NOT EXISTS longest_streak_days INTEGER NOT NULL DEFAULT 0$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 774;
  v_snip TEXT := 'DROP VIEW IF EXISTS public.public_leaderboard';
BEGIN
  EXECUTE $AETHER$DROP VIEW IF EXISTS public.public_leaderboard$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 775;
  v_snip TEXT := 'CREATE VIEW public.public_leaderboard WITH (security_invoker = true) AS SELECT u.id, u.username, u.full_name, u.avatar_url, GREATEST(COALESCE(u.xp, 0), COALESCE';
BEGIN
  EXECUTE $AETHER$CREATE VIEW public.public_leaderboard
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
ORDER BY total_xp DESC, current_streak DESC$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 776;
  v_snip TEXT := 'GRANT SELECT ON public.public_leaderboard TO authenticated, anon';
BEGIN
  EXECUTE $AETHER$GRANT SELECT ON public.public_leaderboard TO authenticated, anon$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

-- ================================================================
-- SOURCE: supabase/migrations/054_usage_events.sql
-- ================================================================
DO $guard$
DECLARE
  v_step INT := 777;
  v_snip TEXT := '-- Migration 054: usage_events for free-tier quota tracking -- -- Lightweight per-user feature usage log. During the free-launch period -- (NEXT_PUBLIC_LAUNCH_U';
BEGIN
  EXECUTE $AETHER$-- Migration 054: usage_events for free-tier quota tracking
--
-- Lightweight per-user feature usage log. During the free-launch period
-- (NEXT_PUBLIC_LAUNCH_UNLIMITED=true) nothing reads it for enforcement;
-- it exists so paid-tier limits can be switched on later without new schema.

CREATE TABLE IF NOT EXISTS public.usage_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  feature TEXT NOT NULL,
  meta JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 778;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_usage_events_user_feature ON public.usage_events(user_id, feature, created_at)';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_usage_events_user_feature
  ON public.usage_events(user_id, feature, created_at)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 779;
  v_snip TEXT := 'ALTER TABLE public.usage_events ENABLE ROW LEVEL SECURITY';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.usage_events ENABLE ROW LEVEL SECURITY$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 780;
  v_snip TEXT := '-- Users can read their own usage; writes go through the service role only -- (lib/usage.ts recordUsageEvent), so no INSERT policy for clients. DROP POLICY IF E';
BEGIN
  EXECUTE $AETHER$-- Users can read their own usage; writes go through the service role only
-- (lib/usage.ts recordUsageEvent), so no INSERT policy for clients.
DROP POLICY IF EXISTS "Users read own usage events" ON public.usage_events$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 781;
  v_snip TEXT := 'DROP POLICY IF EXISTS "Users read own usage events" ON public.usage_events';
BEGIN
  EXECUTE $AETHER$DROP POLICY IF EXISTS "Users read own usage events" ON public.usage_events$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;
DO $guard$
DECLARE
  v_step INT := 782;
  v_snip TEXT := 'CREATE POLICY "Users read own usage events" ON public.usage_events FOR SELECT USING (auth.uid() = user_id)';
BEGIN
  EXECUTE $AETHER$CREATE POLICY "Users read own usage events"
  ON public.usage_events FOR SELECT
  USING (auth.uid() = user_id)$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

-- ================================================================
-- SOURCE: supabase/migrations/055_user_plan_billing.sql
-- ================================================================
DO $guard$
DECLARE
  v_step INT := 783;
  v_snip TEXT := '-- Migration 055: Billing plan columns on users -- -- Adds the subscription state that Stripe webhooks maintain. -- plan stays ''basis'' until a checkout.session.';
BEGIN
  EXECUTE $AETHER$-- Migration 055: Billing plan columns on users
--
-- Adds the subscription state that Stripe webhooks maintain.
-- plan stays 'basis' until a checkout.session.completed / subscription event
-- flips it. All billing UI is hidden until the paid launch; the columns and
-- enforcement hooks exist now so flipping the launch flag is enough.

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS plan TEXT NOT NULL DEFAULT 'basis'
    CHECK (plan IN ('basis', 'plus', 'pro')),
  ADD COLUMN IF NOT EXISTS plan_status TEXT NOT NULL DEFAULT 'free'
    CHECK (plan_status IN ('free', 'active', 'trialing', 'past_due', 'canceled')),
  ADD COLUMN IF NOT EXISTS stripe_customer_id TEXT,
  ADD COLUMN IF NOT EXISTS stripe_subscription_id TEXT$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 784;
  v_snip TEXT := 'CREATE INDEX IF NOT EXISTS idx_users_stripe_customer ON public.users(stripe_customer_id) WHERE stripe_customer_id IS NOT NULL';
BEGIN
  EXECUTE $AETHER$CREATE INDEX IF NOT EXISTS idx_users_stripe_customer
  ON public.users(stripe_customer_id) WHERE stripe_customer_id IS NOT NULL$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 785;
  v_snip TEXT := 'COMMENT ON COLUMN public.users.plan IS ''Subscription tier: basis | plus | pro''';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.users.plan IS 'Subscription tier: basis | plus | pro'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 786;
  v_snip TEXT := 'COMMENT ON COLUMN public.users.plan_status IS ''Stripe subscription lifecycle state''';
BEGIN
  EXECUTE $AETHER$COMMENT ON COLUMN public.users.plan_status IS 'Stripe subscription lifecycle state'$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

-- ================================================================
-- SOURCE: supabase/migrations/056_artisan_queue_purged_status.sql
-- ================================================================
DO $guard$
DECLARE
  v_step INT := 787;
  v_snip TEXT := '-- Migration 056: Allow ''purged'' status on artisan_queue -- -- The artisan webhook (/api/artisan/webhook action=''purge'') marks queue rows -- ''purged'' after thei';
BEGIN
  EXECUTE $AETHER$-- Migration 056: Allow 'purged' status on artisan_queue
--
-- The artisan webhook (/api/artisan/webhook action='purge') marks queue rows
-- 'purged' after their storage object is deleted, so the daemon never
-- re-downloads freed files. The original CHECK (migration 003) only allowed
-- pending/downloaded/processing/completed/failed.

ALTER TABLE public.artisan_queue
  DROP CONSTRAINT IF EXISTS artisan_queue_status_check$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;

DO $guard$
DECLARE
  v_step INT := 788;
  v_snip TEXT := 'ALTER TABLE public.artisan_queue ADD CONSTRAINT artisan_queue_status_check CHECK (status IN (''pending'', ''downloaded'', ''processing'', ''completed'', ''failed'', ''purg';
BEGIN
  EXECUTE $AETHER$ALTER TABLE public.artisan_queue
  ADD CONSTRAINT artisan_queue_status_check
  CHECK (status IN ('pending', 'downloaded', 'processing', 'completed', 'failed', 'purged'))$AETHER$;
EXCEPTION WHEN OTHERS THEN
  INSERT INTO _catchup_errors(step, snippet, err)
  VALUES (v_step, v_snip, SQLERRM);
END
$guard$;



-- ============================================================================
-- ERROR REPORT — run this SELECT after the script completes:
--   SELECT step, snippet, err FROM _catchup_errors
--   WHERE err NOT ILIKE '%already exists%' ORDER BY step;
-- (0 rows = everything applied cleanly; 'already exists' noise is hidden)
-- ============================================================================
SELECT step, snippet, err FROM _catchup_errors
WHERE err NOT ILIKE '%already exists%'
ORDER BY step;
