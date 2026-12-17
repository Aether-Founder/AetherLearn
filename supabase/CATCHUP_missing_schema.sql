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
ALTER TABLE public.calendar_events
  ADD COLUMN IF NOT EXISTS metadata JSONB NOT NULL DEFAULT '{}'::jsonb;

-- ================================================================
-- SOURCE: supabase/migrations/003_test_weeks.sql
-- ================================================================
-- Test-week planning was previously stored only in the local SQLite database.
-- These tables retain its public API model while moving ownership enforcement
-- to Supabase Row Level Security.
CREATE TABLE IF NOT EXISTS public.test_weeks (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT test_weeks_date_order CHECK (end_date >= start_date)
);

CREATE INDEX IF NOT EXISTS idx_test_weeks_user_start ON public.test_weeks(user_id, start_date);

CREATE TABLE IF NOT EXISTS public.test_week_subjects (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  test_week_id UUID NOT NULL REFERENCES public.test_weeks(id) ON DELETE CASCADE,
  subject_id TEXT NOT NULL,
  subject_name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(test_week_id, subject_id)
);

CREATE INDEX IF NOT EXISTS idx_test_week_subjects_week ON public.test_week_subjects(test_week_id);

ALTER TABLE public.test_weeks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_week_subjects ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own test weeks" ON public.test_weeks;
CREATE POLICY "Users manage own test weeks" ON public.test_weeks FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users manage subjects in own test weeks" ON public.test_week_subjects;
CREATE POLICY "Users manage subjects in own test weeks" ON public.test_week_subjects FOR ALL
  USING (EXISTS (
    SELECT 1 FROM public.test_weeks
    WHERE test_weeks.id = test_week_subjects.test_week_id
      AND test_weeks.user_id = auth.uid()
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.test_weeks
    WHERE test_weeks.id = test_week_subjects.test_week_id
      AND test_weeks.user_id = auth.uid()
  ));

DROP TRIGGER IF EXISTS update_test_weeks_updated_at ON public.test_weeks;
CREATE TRIGGER update_test_weeks_updated_at BEFORE UPDATE ON public.test_weeks
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ================================================================
-- SOURCE: supabase/migrations/004_create_ai_usage_and_embeddings.sql
-- ================================================================
-- Migration: AI Usage tracking and Embeddings for RAG

-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- Create ai_usage table for tracking API usage
CREATE TABLE IF NOT EXISTS ai_usage (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('generate_cards', 'tutor_chat', 'summarize', 'embedding')),
  model_used TEXT,
  tokens_in INTEGER DEFAULT 0,
  tokens_out INTEGER DEFAULT 0,
  provider TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE ai_usage ENABLE ROW LEVEL SECURITY;

-- RLS Policies for ai_usage
DROP POLICY IF EXISTS "Users can view own usage" ON ai_usage;
CREATE POLICY "Users can view own usage" ON ai_usage
  FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own usage" ON ai_usage;
CREATE POLICY "Users can insert own usage" ON ai_usage
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Service role full access" ON ai_usage;
CREATE POLICY "Service role full access" ON ai_usage
  FOR ALL
  USING (auth.role() = 'service_role');

-- Index for fast daily usage queries
DROP INDEX IF EXISTS idx_ai_usage_user_date;
CREATE INDEX idx_ai_usage_user_date ON ai_usage(user_id, created_at DESC);
DROP INDEX IF EXISTS idx_ai_usage_action;
CREATE INDEX idx_ai_usage_action ON ai_usage(action, created_at DESC);

-- Create embeddings table for RAG
CREATE TABLE IF NOT EXISTS embeddings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  source_type TEXT NOT NULL CHECK (source_type IN ('flashcard', 'note', 'lesson', 'study_set')),
  source_id UUID NOT NULL,
  content TEXT NOT NULL,
  embedding vector(1536),
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE embeddings ENABLE ROW LEVEL SECURITY;

-- RLS Policies for embeddings
DROP POLICY IF EXISTS "Users can view own embeddings" ON embeddings;
CREATE POLICY "Users can view own embeddings" ON embeddings
  FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own embeddings" ON embeddings;
CREATE POLICY "Users can insert own embeddings" ON embeddings
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own embeddings" ON embeddings;
CREATE POLICY "Users can update own embeddings" ON embeddings
  FOR UPDATE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own embeddings" ON embeddings;
CREATE POLICY "Users can delete own embeddings" ON embeddings
  FOR DELETE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Service role full access" ON embeddings;
CREATE POLICY "Service role full access" ON embeddings
  FOR ALL
  USING (auth.role() = 'service_role');

-- Create IVFFlat index for fast similarity search
-- Note: IVFFlat requires existing data. Create after initial embeddings are added.
-- CREATE INDEX embeddings_vector_idx ON embeddings 
-- USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

-- Create index for source lookups
DROP INDEX IF EXISTS idx_embeddings_source;
CREATE INDEX idx_embeddings_source ON embeddings(source_type, source_id);
DROP INDEX IF EXISTS idx_embeddings_user;
CREATE INDEX idx_embeddings_user ON embeddings(user_id);

-- Create function for similarity search
CREATE OR REPLACE FUNCTION match_embeddings(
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
$$;

-- Create user_settings table for BYOK keys (encrypted)
CREATE TABLE IF NOT EXISTS user_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE NOT NULL,
  settings JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;

-- RLS Policies for user_settings
DROP POLICY IF EXISTS "Users can view own settings" ON user_settings;
CREATE POLICY "Users can view own settings" ON user_settings
  FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own settings" ON user_settings;
CREATE POLICY "Users can insert own settings" ON user_settings
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own settings" ON user_settings;
CREATE POLICY "Users can update own settings" ON user_settings
  FOR UPDATE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Service role full access" ON user_settings;
CREATE POLICY "Service role full access" ON user_settings
  FOR ALL
  USING (auth.role() = 'service_role');

-- Updated_at trigger
CREATE OR REPLACE FUNCTION update_user_settings_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS user_settings_updated_at ON user_settings;
CREATE TRIGGER user_settings_updated_at
  BEFORE UPDATE ON user_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_user_settings_updated_at();

-- Create helper function to get daily usage count
CREATE OR REPLACE FUNCTION get_daily_ai_usage(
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
$$;

-- ================================================================
-- SOURCE: supabase/migrations/004_workspace_items.sql
-- ================================================================
-- ============================================================================
-- TABLE: workspace_items (Obsidian-style file tree for Notes)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.workspace_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('map', 'page')),
  parent_id UUID REFERENCES public.workspace_items(id) ON DELETE CASCADE,
  order_index INTEGER NOT NULL DEFAULT 0,
  content JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for fast tree queries
DROP INDEX IF EXISTS idx_workspace_items_user_id;
CREATE INDEX idx_workspace_items_user_id ON public.workspace_items(user_id);
DROP INDEX IF EXISTS idx_workspace_items_parent_id;
CREATE INDEX idx_workspace_items_parent_id ON public.workspace_items(parent_id);
DROP INDEX IF EXISTS idx_workspace_items_order;
CREATE INDEX idx_workspace_items_order ON public.workspace_items(user_id, parent_id, order_index);

-- Enable RLS
ALTER TABLE public.workspace_items ENABLE ROW LEVEL SECURITY;

-- RLS Policies
DROP POLICY IF EXISTS "Users can view own workspace items" ON public.workspace_items;
CREATE POLICY "Users can view own workspace items" ON public.workspace_items FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own workspace items" ON public.workspace_items;
CREATE POLICY "Users can insert own workspace items" ON public.workspace_items FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own workspace items" ON public.workspace_items;
CREATE POLICY "Users can update own workspace items" ON public.workspace_items FOR UPDATE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own workspace items" ON public.workspace_items;
CREATE POLICY "Users can delete own workspace items" ON public.workspace_items FOR DELETE
  USING (auth.uid() = user_id);

-- Trigger for updated_at
DROP TRIGGER IF EXISTS update_workspace_items_updated_at ON public.workspace_items;
CREATE TRIGGER update_workspace_items_updated_at BEFORE UPDATE ON public.workspace_items
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ================================================================
-- SOURCE: supabase/migrations/005_public_library_and_ratings.sql
-- ================================================================
-- Migration: Public Library, Clone tracking, and Ratings

-- Add public library columns to study_sets
ALTER TABLE study_sets 
ADD COLUMN IF NOT EXISTS is_public BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS clone_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS rating_avg FLOAT DEFAULT 0,
ADD COLUMN IF NOT EXISTS rating_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS cloned_from UUID REFERENCES study_sets(id) ON DELETE SET NULL;

-- Create index for public sets
CREATE INDEX IF NOT EXISTS idx_study_sets_public ON study_sets(is_public, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_study_sets_clone_count ON study_sets(clone_count DESC);

-- Create deck_ratings table
CREATE TABLE IF NOT EXISTS deck_ratings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  deck_id UUID REFERENCES study_sets(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  rating INTEGER CHECK (rating >= 1 AND rating <= 5) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(deck_id, user_id)
);

-- Enable RLS
ALTER TABLE deck_ratings ENABLE ROW LEVEL SECURITY;

-- RLS Policies for deck_ratings
DROP POLICY IF EXISTS "Users can view all ratings" ON deck_ratings;
CREATE POLICY "Users can view all ratings" ON deck_ratings
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Users can insert own ratings" ON deck_ratings;
CREATE POLICY "Users can insert own ratings" ON deck_ratings
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own ratings" ON deck_ratings;
CREATE POLICY "Users can update own ratings" ON deck_ratings
  FOR UPDATE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own ratings" ON deck_ratings;
CREATE POLICY "Users can delete own ratings" ON deck_ratings
  FOR DELETE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Service role full access" ON deck_ratings;
CREATE POLICY "Service role full access" ON deck_ratings
  FOR ALL
  USING (auth.role() = 'service_role');

-- Index for ratings
CREATE INDEX IF NOT EXISTS idx_deck_ratings_deck ON deck_ratings(deck_id);
CREATE INDEX IF NOT EXISTS idx_deck_ratings_user ON deck_ratings(user_id);

-- Update RLS policies for study_sets to allow public access
-- Drop existing SELECT policy if it exists
DROP POLICY IF EXISTS "Users can view own sets" ON study_sets;

-- Create new SELECT policy: own sets + public sets
DROP POLICY IF EXISTS "Users can view own and public sets" ON study_sets;
CREATE POLICY "Users can view own and public sets" ON study_sets
  FOR SELECT
  USING (
    auth.uid() = user_id OR is_public = TRUE
  );

-- Create UPDATE policy: users can update their own sets
DROP POLICY IF EXISTS "Users can update own sets" ON study_sets;
CREATE POLICY "Users can update own sets" ON study_sets
  FOR UPDATE
  USING (auth.uid() = user_id);

-- Function to update rating averages
CREATE OR REPLACE FUNCTION update_deck_rating_stats()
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
$$ LANGUAGE plpgsql;

-- Trigger to update stats on rating insert/update/delete
DROP TRIGGER IF EXISTS deck_rating_stats_trigger ON deck_ratings;
CREATE TRIGGER deck_rating_stats_trigger
  AFTER INSERT OR UPDATE OR DELETE ON deck_ratings
  FOR EACH ROW
  EXECUTE FUNCTION update_deck_rating_stats();

-- Function to clone a study set (transaction)
CREATE OR REPLACE FUNCTION clone_study_set(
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
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ================================================================
-- SOURCE: supabase/migrations/007_templates.sql
-- ================================================================
-- Templates System
-- Allows users to save and instantiate workspace templates

CREATE TABLE IF NOT EXISTS user_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  structure JSONB NOT NULL, -- Full workspace structure: pages, databases, blocks, etc.
  is_public BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for quick template lookup
DROP INDEX IF EXISTS idx_user_templates_user;
CREATE INDEX idx_user_templates_user ON user_templates(user_id);

-- RLS Policies
ALTER TABLE user_templates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own templates" ON user_templates;
CREATE POLICY "Users can view own templates" ON user_templates FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can create own templates" ON user_templates;
CREATE POLICY "Users can create own templates" ON user_templates FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can update own templates" ON user_templates;
CREATE POLICY "Users can update own templates" ON user_templates FOR UPDATE USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can delete own templates" ON user_templates;
CREATE POLICY "Users can delete own templates" ON user_templates FOR DELETE USING (auth.uid() = user_id);

-- Allow viewing public templates
DROP POLICY IF EXISTS "Anyone can view public templates" ON user_templates;
CREATE POLICY "Anyone can view public templates" ON user_templates FOR SELECT USING (is_public = true);

-- ================================================================
-- SOURCE: supabase/migrations/008_tasks.sql
-- ================================================================
-- ============================================================================
-- TABLE: tasks (Planner/Kanban board tasks)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.tasks (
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
);

-- Indexes
DROP INDEX IF EXISTS idx_tasks_user_id;
CREATE INDEX idx_tasks_user_id ON public.tasks(user_id);
DROP INDEX IF EXISTS idx_tasks_status;
CREATE INDEX idx_tasks_status ON public.tasks(status);
DROP INDEX IF EXISTS idx_tasks_due_date;
CREATE INDEX idx_tasks_due_date ON public.tasks(due_date);
DROP INDEX IF EXISTS idx_tasks_priority;
CREATE INDEX idx_tasks_priority ON public.tasks(priority);

-- Enable RLS
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;

-- RLS Policies
DROP POLICY IF EXISTS "Users can view own tasks" ON public.tasks;
CREATE POLICY "Users can view own tasks" ON public.tasks FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own tasks" ON public.tasks;
CREATE POLICY "Users can insert own tasks" ON public.tasks FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own tasks" ON public.tasks;
CREATE POLICY "Users can update own tasks" ON public.tasks FOR UPDATE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own tasks" ON public.tasks;
CREATE POLICY "Users can delete own tasks" ON public.tasks FOR DELETE
  USING (auth.uid() = user_id);

-- Trigger for updated_at
DROP TRIGGER IF EXISTS update_tasks_updated_at ON public.tasks;
CREATE TRIGGER update_tasks_updated_at BEFORE UPDATE ON public.tasks
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
-- ================================================================
-- SOURCE: supabase/migrations/009_grades.sql
-- ================================================================
-- ============================================================================
-- TABLE: grades (Student grades and test results)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.grades (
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
);

-- Indexes
DROP INDEX IF EXISTS idx_grades_user_id;
CREATE INDEX idx_grades_user_id ON public.grades(user_id);
DROP INDEX IF EXISTS idx_grades_subject_id;
CREATE INDEX idx_grades_subject_id ON public.grades(subject_id);
DROP INDEX IF EXISTS idx_grades_period;
CREATE INDEX idx_grades_period ON public.grades(period);
DROP INDEX IF EXISTS idx_grades_test_date;
CREATE INDEX idx_grades_test_date ON public.grades(test_date);

-- Enable RLS
ALTER TABLE public.grades ENABLE ROW LEVEL SECURITY;

-- RLS Policies
DROP POLICY IF EXISTS "Users can view own grades" ON public.grades;
CREATE POLICY "Users can view own grades" ON public.grades FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own grades" ON public.grades;
CREATE POLICY "Users can insert own grades" ON public.grades FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own grades" ON public.grades;
CREATE POLICY "Users can update own grades" ON public.grades FOR UPDATE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own grades" ON public.grades;
CREATE POLICY "Users can delete own grades" ON public.grades FOR DELETE
  USING (auth.uid() = user_id);

-- Trigger for updated_at
DROP TRIGGER IF EXISTS update_grades_updated_at ON public.grades;
CREATE TRIGGER update_grades_updated_at BEFORE UPDATE ON public.grades
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
-- ================================================================
-- SOURCE: supabase/migrations/010_add_avatar_url.sql
-- ================================================================
-- ============================================================================
-- Add avatar_url to users table if not exists
-- ============================================================================
ALTER TABLE public.users 
  ADD COLUMN IF NOT EXISTS avatar_url TEXT;

-- ================================================================
-- SOURCE: supabase/migrations/011_create_avatars_bucket.sql
-- ================================================================
-- ============================================================================
-- Create avatars storage bucket
-- ============================================================================
-- Note: This needs to be run in Supabase SQL Editor as it creates storage buckets
-- which are not standard SQL tables

-- Create the avatars bucket
INSERT INTO storage.buckets (id, name, public) 
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO NOTHING;

-- Allow authenticated users to upload avatars
DROP POLICY IF EXISTS "Users can upload avatars" ON storage;
CREATE POLICY "Users can upload avatars" ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Allow users to view their own avatars
DROP POLICY IF EXISTS "Users can view avatars" ON storage;
CREATE POLICY "Users can view avatars" ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'avatars');

-- Allow users to update their own avatars
DROP POLICY IF EXISTS "Users can update avatars" ON storage;
CREATE POLICY "Users can update avatars" ON storage.objects FOR UPDATE
  TO authenticated
  WITH CHECK (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

-- Allow users to delete their own avatars
DROP POLICY IF EXISTS "Users can delete avatars" ON storage;
CREATE POLICY "Users can delete avatars" ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);

-- ================================================================
-- SOURCE: supabase/migrations/012_artisan_queue.sql
-- ================================================================
-- Artisan AI Queue Table
-- Tracks user uploads for the "Wizard of Oz" AI processing workflow

CREATE TABLE IF NOT EXISTS artisan_queue (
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
);

-- Indexes for efficient queries
CREATE INDEX IF NOT EXISTS idx_artisan_queue_user_id ON artisan_queue(user_id);
CREATE INDEX IF NOT EXISTS idx_artisan_queue_status ON artisan_queue(status);
CREATE INDEX IF NOT EXISTS idx_artisan_queue_created_at ON artisan_queue(created_at DESC);

-- Update timestamp trigger
CREATE OR REPLACE FUNCTION update_artisan_queue_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_artisan_queue_updated_at ON artisan_queue;
CREATE TRIGGER trigger_update_artisan_queue_updated_at
  BEFORE UPDATE ON artisan_queue
  FOR EACH ROW
  EXECUTE FUNCTION update_artisan_queue_updated_at();

-- Enable RLS
ALTER TABLE artisan_queue ENABLE ROW LEVEL SECURITY;

-- Users can view their own queue entries
DROP POLICY IF EXISTS "Users can view own artisan queue" ON artisan_queue;
CREATE POLICY "Users can view own artisan queue" ON artisan_queue FOR SELECT
  USING (auth.uid() = user_id);

-- Users can insert their own queue entries
DROP POLICY IF EXISTS "Users can insert own artisan queue" ON artisan_queue;
CREATE POLICY "Users can insert own artisan queue" ON artisan_queue FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Admin (founder) can view all entries
-- Assumes there's an is_admin column in users table or similar
-- For now, we'll allow service role to manage
DROP POLICY IF EXISTS "Service role can manage artisan queue" ON artisan_queue;
CREATE POLICY "Service role can manage artisan queue" ON artisan_queue FOR ALL
  USING (auth.role() = 'service_role');

-- ================================================================
-- SOURCE: supabase/migrations/013_create_artisan_inbox_bucket.sql
-- ================================================================
-- Create artisan-inbox storage bucket for AI file uploads
-- This is a private bucket where users upload heavy files for processing
-- Founder downloads locally, processes, then purges the original file

INSERT INTO storage.buckets (id, name, public)
VALUES ('artisan-inbox', 'artisan-inbox', false)
ON CONFLICT (id) DO NOTHING;

-- NOTE: RLS on storage.objects is already enabled by Supabase on hosted
-- projects, and the table is owned by supabase_storage_admin — running
-- ALTER TABLE ... ENABLE ROW LEVEL SECURITY here fails with
-- "must be owner of table objects" (SQLSTATE 42501). It is intentionally
-- omitted. Only the policies below are needed.

-- Users can upload to artisan-inbox
DROP POLICY IF EXISTS "Users can upload to artisan-inbox" ON storage;
CREATE POLICY "Users can upload to artisan-inbox" ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'artisan-inbox' 
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- Users can view their own files
DROP POLICY IF EXISTS "Users can view own artisan-inbox files" ON storage;
CREATE POLICY "Users can view own artisan-inbox files" ON storage.objects FOR SELECT
  USING (
    bucket_id = 'artisan-inbox'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- Users can delete their own files
DROP POLICY IF EXISTS "Users can delete own artisan-inbox files" ON storage;
CREATE POLICY "Users can delete own artisan-inbox files" ON storage.objects FOR DELETE
  USING (
    bucket_id = 'artisan-inbox'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

-- Service role (admin) can do everything
DROP POLICY IF EXISTS "Service role full access artisan-inbox" ON storage;
CREATE POLICY "Service role full access artisan-inbox" ON storage.objects FOR ALL
  USING (auth.role() = 'service_role');

-- ================================================================
-- SOURCE: supabase/migrations/014_update_study_sets_for_artisan.sql
-- ================================================================
-- Update study_sets table to support Artisan AI results
-- Adds fields for summary, quizzes, and other AI-generated content

ALTER TABLE public.study_sets
  ADD COLUMN IF NOT EXISTS is_artisan_generated BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS artisan_summary TEXT,
  ADD COLUMN IF NOT EXISTS artisan_quizzes JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS artisan_source_file TEXT,
  ADD COLUMN IF NOT EXISTS artisan_queue_id UUID REFERENCES public.artisan_queue(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS artisan_generated_at TIMESTAMPTZ;

-- Index for artisan-generated sets
CREATE INDEX IF NOT EXISTS idx_study_sets_is_artisan ON public.study_sets(is_artisan_generated) WHERE is_artisan_generated = TRUE;
CREATE INDEX IF NOT EXISTS idx_study_sets_artisan_queue ON public.study_sets(artisan_queue_id);

-- Add comment
COMMENT ON COLUMN public.study_sets.is_artisan_generated IS 'Whether this set was generated by Artisan AI';
COMMENT ON COLUMN public.study_sets.artisan_summary IS 'AI-generated summary of the source material';
COMMENT ON COLUMN public.study_sets.artisan_quizzes IS 'AI-generated quiz questions and answers';
COMMENT ON COLUMN public.study_sets.artisan_source_file IS 'Original source file name';
COMMENT ON COLUMN public.study_sets.artisan_queue_id IS 'Reference to the artisan queue entry';
COMMENT ON COLUMN public.study_sets.artisan_generated_at IS 'When the AI generation was completed';

-- Ensure is_public column exists (it should from original schema)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'study_sets' AND column_name = 'is_public'
  ) THEN
    ALTER TABLE public.study_sets ADD COLUMN is_public BOOLEAN DEFAULT FALSE;
  END IF;
END $$;


-- ================================================================
-- SOURCE: supabase/migrations/015_gamification_preferences.sql
-- ================================================================
-- Add gamification preferences to users table
-- User can opt-in to gamification features (XP, streaks, etc.)

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS gamification_enabled BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS total_xp INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS current_streak INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS longest_streak INTEGER DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_study_date DATE;

-- Index for leaderboard queries
CREATE INDEX IF NOT EXISTS idx_users_total_xp ON public.users(total_xp DESC) WHERE gamification_enabled = TRUE;

-- Add comment
COMMENT ON COLUMN public.users.gamification_enabled IS 'Whether user has opted into gamification features (XP, streaks, etc.)';
COMMENT ON COLUMN public.users.total_xp IS 'Total XP points earned across all activities';
COMMENT ON COLUMN public.users.current_streak IS 'Current consecutive days studied';
COMMENT ON COLUMN public.users.longest_streak IS 'Longest streak achieved';
COMMENT ON COLUMN public.users.last_study_date IS 'Last date the user studied';

-- ================================================================
-- SOURCE: supabase/migrations/016_planner_subtasks.sql
-- ================================================================
-- Add subtask support to planner tasks
-- Enhances workspace_items table for hierarchical task management

ALTER TABLE public.workspace_items
  ADD COLUMN IF NOT EXISTS parent_id UUID REFERENCES public.workspace_items(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS is_completed BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;

-- Index for parent-child relationships
CREATE INDEX IF NOT EXISTS idx_workspace_items_parent_id ON public.workspace_items(parent_id);
CREATE INDEX IF NOT EXISTS idx_workspace_items_is_completed ON public.workspace_items(is_completed);

-- Add comment
COMMENT ON COLUMN public.workspace_items.parent_id IS 'Parent task ID for subtasks (null for top-level tasks)';
COMMENT ON COLUMN public.workspace_items.is_completed IS 'Whether the task is completed';
COMMENT ON COLUMN public.workspace_items.completed_at IS 'When the task was completed';

-- ================================================================
-- SOURCE: supabase/migrations/017_recurring_events.sql
-- ================================================================
-- Add recurring events to calendar
-- Enhances calendar_events table for recurring event support

ALTER TABLE public.calendar_events
  ADD COLUMN IF NOT EXISTS is_recurring BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS recurrence_rule TEXT, -- 'daily', 'weekly', 'monthly', 'yearly'
  ADD COLUMN IF NOT EXISTS recurrence_end_date DATE,
  ADD COLUMN IF NOT EXISTS recurrence_count INTEGER;

-- Index for recurring events
CREATE INDEX IF NOT EXISTS idx_calendar_events_is_recurring ON public.calendar_events(is_recurring);

-- Add comment
COMMENT ON COLUMN public.calendar_events.is_recurring IS 'Whether this event recurs';
COMMENT ON COLUMN public.calendar_events.recurrence_rule IS 'Recurrence pattern: daily, weekly, monthly, yearly';
COMMENT ON COLUMN public.calendar_events.recurrence_end_date IS 'When recurrence should end (optional)';
COMMENT ON COLUMN public.calendar_events.recurrence_count IS 'Maximum number of occurrences (optional)';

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
CREATE TABLE IF NOT EXISTS public.inbox (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  completed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
DROP INDEX IF EXISTS idx_inbox_user_id;
CREATE INDEX idx_inbox_user_id ON public.inbox(user_id);
DROP INDEX IF EXISTS idx_inbox_completed;
CREATE INDEX idx_inbox_completed ON public.inbox(completed);
DROP INDEX IF EXISTS idx_inbox_created_at;
CREATE INDEX idx_inbox_created_at ON public.inbox(created_at DESC);

-- Enable RLS
ALTER TABLE public.inbox ENABLE ROW LEVEL SECURITY;

-- RLS Policies
DROP POLICY IF EXISTS "Users can view own inbox" ON public.inbox;
CREATE POLICY "Users can view own inbox" ON public.inbox FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own inbox" ON public.inbox;
CREATE POLICY "Users can insert own inbox" ON public.inbox FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own inbox" ON public.inbox;
CREATE POLICY "Users can update own inbox" ON public.inbox FOR UPDATE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own inbox" ON public.inbox;
CREATE POLICY "Users can delete own inbox" ON public.inbox FOR DELETE
  USING (auth.uid() = user_id);

-- Trigger for updated_at
DROP TRIGGER IF EXISTS update_inbox_updated_at ON public.inbox;
CREATE TRIGGER update_inbox_updated_at BEFORE UPDATE ON public.inbox
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- COMPLETION MESSAGE
-- ============================================================================

DO $$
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
END $$;

-- ================================================================
-- SOURCE: supabase/migrations/022_create_artisan_queue_no_fk.sql
-- ================================================================
-- ============================================================================
-- Create Artisan Queue Table (without decks FK)
-- This creates the artisan_queue table without the foreign key to decks
-- since the decks table doesn't exist yet
-- ============================================================================

-- Create the enum if it doesn't exist
DO $$ BEGIN
  CREATE TYPE artisan_status AS ENUM ('pending', 'processing', 'completed', 'failed');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Create the artisan_queue table
CREATE TABLE IF NOT EXISTS public.artisan_queue (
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
);

-- Create indexes if they don't exist
CREATE INDEX IF NOT EXISTS idx_artisan_queue_status ON public.artisan_queue(status);
CREATE INDEX IF NOT EXISTS idx_artisan_queue_user ON public.artisan_queue(user_id);

-- Create trigger for updated_at
DROP TRIGGER IF EXISTS update_artisan_queue_updated_at ON public.artisan_queue;
DROP TRIGGER IF EXISTS update_artisan_queue_updated_at ON public.artisan_queue;
CREATE TRIGGER update_artisan_queue_updated_at BEFORE UPDATE ON public.artisan_queue
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Enable RLS
ALTER TABLE public.artisan_queue ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can view own artisan_queue" ON public.artisan_queue;
DROP POLICY IF EXISTS "Users can insert own artisan_queue" ON public.artisan_queue;
DROP POLICY IF EXISTS "Users can update own artisan_queue" ON public.artisan_queue;
DROP POLICY IF EXISTS "Users can delete own artisan_queue" ON public.artisan_queue;

-- Create RLS policies
DROP POLICY IF EXISTS "Users can view own artisan_queue" ON public.artisan_queue;
CREATE POLICY "Users can view own artisan_queue" ON public.artisan_queue FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own artisan_queue" ON public.artisan_queue;
CREATE POLICY "Users can insert own artisan_queue" ON public.artisan_queue FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own artisan_queue" ON public.artisan_queue;
CREATE POLICY "Users can update own artisan_queue" ON public.artisan_queue FOR UPDATE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own artisan_queue" ON public.artisan_queue;
CREATE POLICY "Users can delete own artisan_queue" ON public.artisan_queue FOR DELETE
  USING (auth.uid() = user_id);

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
CREATE TABLE IF NOT EXISTS public.subjects (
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
);

-- Chapters table (chapters)
CREATE TABLE IF NOT EXISTS public.subject_chapters (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  subject_id UUID REFERENCES public.subjects(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  number INTEGER NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(subject_id, number)
);

-- Topics table (topics)
CREATE TABLE IF NOT EXISTS public.subject_topics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  chapter_id UUID REFERENCES public.subject_chapters(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  learning_goals TEXT[], -- Array of learning goals
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Mastery tracking table
CREATE TABLE IF NOT EXISTS public.mastery_tracking (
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
);

-- Test dates table
CREATE TABLE IF NOT EXISTS public.subject_tests (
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
);

-- Grades table
CREATE TABLE IF NOT EXISTS public.subject_grades (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  subject_id UUID REFERENCES public.subjects(id) ON DELETE CASCADE NOT NULL,
  test_id UUID REFERENCES public.subject_tests(id) ON DELETE SET NULL,
  grade NUMERIC(3,1) NOT NULL,
  test_date DATE NOT NULL,
  weight INTEGER DEFAULT 1,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_subjects_user ON public.subjects(user_id);
CREATE INDEX IF NOT EXISTS idx_subject_chapters_subject ON public.subject_chapters(subject_id);
CREATE INDEX IF NOT EXISTS idx_subject_topics_chapter ON public.subject_topics(chapter_id);
CREATE INDEX IF NOT EXISTS idx_mastery_tracking_user ON public.mastery_tracking(user_id);
CREATE INDEX IF NOT EXISTS idx_mastery_tracking_topic ON public.mastery_tracking(topic_id);
CREATE INDEX IF NOT EXISTS idx_subject_tests_subject ON public.subject_tests(subject_id);
CREATE INDEX IF NOT EXISTS idx_subject_tests_date ON public.subject_tests(test_date);
CREATE INDEX IF NOT EXISTS idx_subject_grades_subject ON public.subject_grades(subject_id);

-- Triggers for updated_at (drop if exists first)
DROP TRIGGER IF EXISTS update_subjects_updated_at ON public.subjects;
DROP TRIGGER IF EXISTS update_subjects_updated_at ON public.subjects;
CREATE TRIGGER update_subjects_updated_at BEFORE UPDATE ON public.subjects
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_subject_chapters_updated_at ON public.subject_chapters;
DROP TRIGGER IF EXISTS update_subject_chapters_updated_at ON public.subject_chapters;
CREATE TRIGGER update_subject_chapters_updated_at BEFORE UPDATE ON public.subject_chapters
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_subject_topics_updated_at ON public.subject_topics;
DROP TRIGGER IF EXISTS update_subject_topics_updated_at ON public.subject_topics;
CREATE TRIGGER update_subject_topics_updated_at BEFORE UPDATE ON public.subject_topics
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_mastery_tracking_updated_at ON public.mastery_tracking;
DROP TRIGGER IF EXISTS update_mastery_tracking_updated_at ON public.mastery_tracking;
CREATE TRIGGER update_mastery_tracking_updated_at BEFORE UPDATE ON public.mastery_tracking
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_subject_tests_updated_at ON public.subject_tests;
DROP TRIGGER IF EXISTS update_subject_tests_updated_at ON public.subject_tests;
CREATE TRIGGER update_subject_tests_updated_at BEFORE UPDATE ON public.subject_tests
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- RLS Policies
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subject_chapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subject_topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mastery_tracking ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subject_tests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subject_grades ENABLE ROW LEVEL SECURITY;

-- Subjects policies
DROP POLICY IF EXISTS "Users can view own subjects" ON public.subjects;
DROP POLICY IF EXISTS "Users can insert own subjects" ON public.subjects;
DROP POLICY IF EXISTS "Users can update own subjects" ON public.subjects;
DROP POLICY IF EXISTS "Users can delete own subjects" ON public.subjects;

DROP POLICY IF EXISTS "Users can view own subjects" ON public.subjects;
CREATE POLICY "Users can view own subjects" ON public.subjects FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own subjects" ON public.subjects;
CREATE POLICY "Users can insert own subjects" ON public.subjects FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own subjects" ON public.subjects;
CREATE POLICY "Users can update own subjects" ON public.subjects FOR UPDATE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own subjects" ON public.subjects;
CREATE POLICY "Users can delete own subjects" ON public.subjects FOR DELETE
  USING (auth.uid() = user_id);

-- Chapters policies (through subject ownership)
DROP POLICY IF EXISTS "Users can view chapters of own subjects" ON public.subject_chapters;
DROP POLICY IF EXISTS "Users can insert chapters for own subjects" ON public.subject_chapters;
DROP POLICY IF EXISTS "Users can update chapters of own subjects" ON public.subject_chapters;
DROP POLICY IF EXISTS "Users can delete chapters of own subjects" ON public.subject_chapters;

DROP POLICY IF EXISTS "Users can view chapters of own subjects" ON public.subject_chapters;
CREATE POLICY "Users can view chapters of own subjects" ON public.subject_chapters FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.subjects 
      WHERE subjects.id = subject_chapters.subject_id 
      AND subjects.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users can insert chapters for own subjects" ON public.subject_chapters;
CREATE POLICY "Users can insert chapters for own subjects" ON public.subject_chapters FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.subjects 
      WHERE subjects.id = subject_chapters.subject_id 
      AND subjects.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users can update chapters of own subjects" ON public.subject_chapters;
CREATE POLICY "Users can update chapters of own subjects" ON public.subject_chapters FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.subjects 
      WHERE subjects.id = subject_chapters.subject_id 
      AND subjects.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users can delete chapters of own subjects" ON public.subject_chapters;
CREATE POLICY "Users can delete chapters of own subjects" ON public.subject_chapters FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.subjects 
      WHERE subjects.id = subject_chapters.subject_id 
      AND subjects.user_id = auth.uid()
    )
  );

-- Topics policies (through chapter ownership)
DROP POLICY IF EXISTS "Users can view topics of own chapters" ON public.subject_topics;
DROP POLICY IF EXISTS "Users can insert topics for own chapters" ON public.subject_topics;
DROP POLICY IF EXISTS "Users can update topics of own chapters" ON public.subject_topics;
DROP POLICY IF EXISTS "Users can delete topics of own chapters" ON public.subject_topics;

DROP POLICY IF EXISTS "Users can view topics of own chapters" ON public.subject_topics;
CREATE POLICY "Users can view topics of own chapters" ON public.subject_topics FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.subject_chapters sc
      JOIN public.subjects s ON s.id = sc.subject_id
      WHERE sc.id = subject_topics.chapter_id 
      AND s.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users can insert topics for own chapters" ON public.subject_topics;
CREATE POLICY "Users can insert topics for own chapters" ON public.subject_topics FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.subject_chapters sc
      JOIN public.subjects s ON s.id = sc.subject_id
      WHERE sc.id = subject_topics.chapter_id 
      AND s.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users can update topics of own chapters" ON public.subject_topics;
CREATE POLICY "Users can update topics of own chapters" ON public.subject_topics FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.subject_chapters sc
      JOIN public.subjects s ON s.id = sc.subject_id
      WHERE sc.id = subject_topics.chapter_id 
      AND s.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users can delete topics of own chapters" ON public.subject_topics;
CREATE POLICY "Users can delete topics of own chapters" ON public.subject_topics FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.subject_chapters sc
      JOIN public.subjects s ON s.id = sc.subject_id
      WHERE sc.id = subject_topics.chapter_id 
      AND s.user_id = auth.uid()
    )
  );

-- Mastery tracking policies
DROP POLICY IF EXISTS "Users can view own mastery tracking" ON public.mastery_tracking;
DROP POLICY IF EXISTS "Users can insert own mastery tracking" ON public.mastery_tracking;
DROP POLICY IF EXISTS "Users can update own mastery tracking" ON public.mastery_tracking;
DROP POLICY IF EXISTS "Users can delete own mastery tracking" ON public.mastery_tracking;

DROP POLICY IF EXISTS "Users can view own mastery tracking" ON public.mastery_tracking;
CREATE POLICY "Users can view own mastery tracking" ON public.mastery_tracking FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own mastery tracking" ON public.mastery_tracking;
CREATE POLICY "Users can insert own mastery tracking" ON public.mastery_tracking FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own mastery tracking" ON public.mastery_tracking;
CREATE POLICY "Users can update own mastery tracking" ON public.mastery_tracking FOR UPDATE
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own mastery tracking" ON public.mastery_tracking;
CREATE POLICY "Users can delete own mastery tracking" ON public.mastery_tracking FOR DELETE
  USING (auth.uid() = user_id);

-- Tests policies (through subject ownership)
DROP POLICY IF EXISTS "Users can view tests of own subjects" ON public.subject_tests;
DROP POLICY IF EXISTS "Users can insert tests for own subjects" ON public.subject_tests;
DROP POLICY IF EXISTS "Users can update tests of own subjects" ON public.subject_tests;
DROP POLICY IF EXISTS "Users can delete tests of own subjects" ON public.subject_tests;

DROP POLICY IF EXISTS "Users can view tests of own subjects" ON public.subject_tests;
CREATE POLICY "Users can view tests of own subjects" ON public.subject_tests FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.subjects 
      WHERE subjects.id = subject_tests.subject_id 
      AND subjects.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users can insert tests for own subjects" ON public.subject_tests;
CREATE POLICY "Users can insert tests for own subjects" ON public.subject_tests FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.subjects 
      WHERE subjects.id = subject_tests.subject_id 
      AND subjects.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users can update tests of own subjects" ON public.subject_tests;
CREATE POLICY "Users can update tests of own subjects" ON public.subject_tests FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.subjects 
      WHERE subjects.id = subject_tests.subject_id 
      AND subjects.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users can delete tests of own subjects" ON public.subject_tests;
CREATE POLICY "Users can delete tests of own subjects" ON public.subject_tests FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.subjects 
      WHERE subjects.id = subject_tests.subject_id 
      AND subjects.user_id = auth.uid()
    )
  );

-- Grades policies (through subject ownership)
DROP POLICY IF EXISTS "Users can view grades of own subjects" ON public.subject_grades;
DROP POLICY IF EXISTS "Users can insert grades for own subjects" ON public.subject_grades;
DROP POLICY IF EXISTS "Users can update grades of own subjects" ON public.subject_grades;
DROP POLICY IF EXISTS "Users can delete grades of own subjects" ON public.subject_grades;

DROP POLICY IF EXISTS "Users can view grades of own subjects" ON public.subject_grades;
CREATE POLICY "Users can view grades of own subjects" ON public.subject_grades FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.subjects 
      WHERE subjects.id = subject_grades.subject_id 
      AND subjects.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users can insert grades for own subjects" ON public.subject_grades;
CREATE POLICY "Users can insert grades for own subjects" ON public.subject_grades FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.subjects 
      WHERE subjects.id = subject_grades.subject_id 
      AND subjects.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users can update grades of own subjects" ON public.subject_grades;
CREATE POLICY "Users can update grades of own subjects" ON public.subject_grades FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.subjects 
      WHERE subjects.id = subject_grades.subject_id 
      AND subjects.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Users can delete grades of own subjects" ON public.subject_grades;
CREATE POLICY "Users can delete grades of own subjects" ON public.subject_grades FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.subjects 
      WHERE subjects.id = subject_grades.subject_id 
      AND subjects.user_id = auth.uid()
    )
  );

-- ================================================================
-- SOURCE: supabase/migrations/025_add_subject_id_to_study_sets.sql
-- ================================================================
-- Add subject_id field to study_sets to integrate Leersets with Vakken
-- This allows study sets to be linked to specific subjects for better organization

-- Check if column already exists before adding
DO $$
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
END $$;

-- ================================================================
-- SOURCE: supabase/migrations/026_curriculum_content_items.sql
-- ================================================================
-- Links Supabase learning content to the existing digital subject/chapter/paragraph hierarchy.
create table if not exists public.curriculum_content_items (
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
);

create index if not exists curriculum_content_items_location_idx
  on public.curriculum_content_items(subject_id, chapter_id, paragraph_id, sort_order);

alter table public.curriculum_content_items enable row level security;
DROP POLICY IF EXISTS "Public can read curriculum content items" ON public.curriculum_content_items;
CREATE POLICY "Public can read curriculum content items" ON public.curriculum_content_items for select using (true);

-- ================================================================
-- SOURCE: supabase/migrations/027_global_catalog_seed_and_observability.sql (extract only)
-- Achievement definitions are global. public.achievements remains a record of
-- achievements unlocked by an individual user and is intentionally not seeded.
CREATE TABLE IF NOT EXISTS public.achievement_definitions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  icon TEXT NOT NULL,
  requirement TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE public.achievement_definitions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can read achievement definitions" ON public.achievement_definitions;
DROP POLICY IF EXISTS "Anyone can read achievement definitions" ON public.achievement_definitions;
CREATE POLICY "Anyone can read achievement definitions" ON public.achievement_definitions
  FOR SELECT USING (TRUE);

-- Client-side and server-side exception records. The public insert policy only
-- accepts anonymous telemetry; querying it is restricted to the service role.
CREATE TABLE IF NOT EXISTS public.error_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  fingerprint TEXT,
  message TEXT NOT NULL,
  stack TEXT,
  route TEXT,
  context JSONB NOT NULL DEFAULT '{}'::jsonb,
  user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS error_logs_created_at_idx ON public.error_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS error_logs_fingerprint_idx ON public.error_logs(fingerprint);
ALTER TABLE public.error_logs ENABLE ROW LEVEL SECURITY;

-- SOURCE: supabase/migrations/028_content_buttons.sql
-- ================================================================
-- ============================================================================
-- Button/Shortcut Links Table
-- This table stores button/shortcut configurations for navigation
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.content_buttons (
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
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_content_buttons_placement ON public.content_buttons(placement, placement_id);
CREATE INDEX IF NOT EXISTS idx_content_buttons_target ON public.content_buttons(target_type, target_id);
CREATE INDEX IF NOT EXISTS idx_content_buttons_created_by ON public.content_buttons(created_by);
CREATE INDEX IF NOT EXISTS idx_content_buttons_active ON public.content_buttons(is_active) WHERE is_active = TRUE;

-- Foreign key for placement_id (can reference subjects, chapters, or topics)
ALTER TABLE public.content_buttons 
  ADD CONSTRAINT fk_content_buttons_placement_subject 
    FOREIGN KEY (placement_id) REFERENCES public.subjects(id) ON DELETE CASCADE;

-- Enable RLS
ALTER TABLE public.content_buttons ENABLE ROW LEVEL SECURITY;

-- RLS Policies
DROP POLICY IF EXISTS "Users can view own buttons" ON public.content_buttons;
CREATE POLICY "Users can view own buttons" ON public.content_buttons FOR SELECT
  USING (auth.uid() = created_by);

DROP POLICY IF EXISTS "Users can insert own buttons" ON public.content_buttons;
CREATE POLICY "Users can insert own buttons" ON public.content_buttons FOR INSERT
  WITH CHECK (auth.uid() = created_by);

DROP POLICY IF EXISTS "Users can update own buttons" ON public.content_buttons;
CREATE POLICY "Users can update own buttons" ON public.content_buttons FOR UPDATE
  USING (auth.uid() = created_by);

DROP POLICY IF EXISTS "Users can delete own buttons" ON public.content_buttons;
CREATE POLICY "Users can delete own buttons" ON public.content_buttons FOR DELETE
  USING (auth.uid() = created_by);

-- Trigger for updated_at
DROP TRIGGER IF EXISTS update_content_buttons_updated_at ON public.content_buttons;
DROP TRIGGER IF EXISTS update_content_buttons_updated_at ON public.content_buttons;
CREATE TRIGGER update_content_buttons_updated_at BEFORE UPDATE ON public.content_buttons
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- Completion Message
-- ============================================================================

DO $$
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
END $$;
-- ================================================================
-- SOURCE: supabase/migrations/029_secret_subject_access.sql
-- ================================================================
-- Table for tracking secret subject access requests
CREATE TABLE IF NOT EXISTS secret_subject_access (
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
);

-- Add index for faster lookups
CREATE INDEX IF NOT EXISTS idx_secret_subject_access_user_id ON secret_subject_access(user_id);
CREATE INDEX IF NOT EXISTS idx_secret_subject_access_secret_subject_id ON secret_subject_access(secret_subject_id);
CREATE INDEX IF NOT EXISTS idx_secret_subject_access_status ON secret_subject_access(status);

-- Add RLS policies
ALTER TABLE secret_subject_access ENABLE ROW LEVEL SECURITY;

-- Users can only see their own access requests
DROP POLICY IF EXISTS "Users can view own secret subject access" ON secret_subject_access;
CREATE POLICY "Users can view own secret subject access" ON secret_subject_access FOR SELECT
  USING (auth.uid() = user_id);

-- Only admins can update access status (you may need to create an admin role)
DROP POLICY IF EXISTS "Admins can update secret subject access" ON secret_subject_access;
CREATE POLICY "Admins can update secret subject access" ON secret_subject_access FOR UPDATE
  USING (true); -- TODO: Replace with actual admin check

-- Only admins can insert access requests (or allow users to request)
DROP POLICY IF EXISTS "Users can create secret subject access requests" ON secret_subject_access;
CREATE POLICY "Users can create secret subject access requests" ON secret_subject_access FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically update updated_at
DROP TRIGGER IF EXISTS update_secret_subject_access_updated_at ON secret_subject_access;
CREATE TRIGGER update_secret_subject_access_updated_at
  BEFORE UPDATE ON secret_subject_access
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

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
ALTER TABLE public.users
ADD COLUMN IF NOT EXISTS educational_level TEXT DEFAULT 'middle-school' CHECK (educational_level IN ('middle-school', 'high-school', 'university', 'professional'));

-- Add country code field for regional defaults
ALTER TABLE public.users
ADD COLUMN IF NOT EXISTS country_code CHAR(2);

-- Add curriculum system field for exam preparation
ALTER TABLE public.users
ADD COLUMN IF NOT EXISTS curriculum_system TEXT;

-- Add language preference field (in addition to existing language in preferences)
ALTER TABLE public.users
ADD COLUMN IF NOT EXISTS language_code TEXT DEFAULT 'nl';

-- Add onboarding completion tracking
ALTER TABLE public.users
ADD COLUMN IF NOT EXISTS onboarding_completed BOOLEAN DEFAULT FALSE;

ALTER TABLE public.users
ADD COLUMN IF NOT EXISTS onboarding_completed_at TIMESTAMPTZ;

-- Add learning goals (array for flexibility)
ALTER TABLE public.users
ADD COLUMN IF NOT EXISTS learning_goals TEXT[];

-- Add preferred domains for content recommendations
ALTER TABLE public.users
ADD COLUMN IF NOT EXISTS preferred_domains TEXT[];

-- Add preferred subjects for content recommendations
ALTER TABLE public.users
ADD COLUMN IF NOT EXISTS preferred_subjects TEXT[];

-- Add selected subjects array (user's chosen subjects from onboarding)
ALTER TABLE public.users
ADD COLUMN IF NOT EXISTS selected_subjects TEXT[];

-- Create index for educational level queries
CREATE INDEX IF NOT EXISTS idx_users_educational_level ON public.users(educational_level);

-- Create index for country code queries
CREATE INDEX IF NOT EXISTS idx_users_country_code ON public.users(country_code);

-- Create index for language code queries
CREATE INDEX IF NOT EXISTS idx_users_language_code ON public.users(language_code);

-- Add comment to document the changes
COMMENT ON COLUMN public.users.educational_level IS 'Educational level: middle-school, high-school, university, or professional. Default is middle-school to preserve existing behavior.';

COMMENT ON COLUMN public.users.country_code IS 'ISO 3166-1 alpha-2 country code for regional content defaults.';

COMMENT ON COLUMN public.users.curriculum_system IS 'Curriculum system identifier (e.g., nl-vwo, us-ap-physics, uk-gcse) for exam preparation.';

COMMENT ON COLUMN public.users.language_code IS 'User preferred language code (e.g., nl, en, es). Defaults to nl for Dutch users.';

COMMENT ON COLUMN public.users.onboarding_completed IS 'Whether user has completed the internationalized onboarding flow.';

COMMENT ON COLUMN public.users.learning_goals IS 'Array of learning goals (e.g., exam-prep, skill-upgrade, certification).';

COMMENT ON COLUMN public.users.preferred_domains IS 'Array of preferred content domains (e.g., stem, languages, business).';

COMMENT ON COLUMN public.users.preferred_subjects IS 'Array of preferred subjects for recommendations.';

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
CREATE TABLE IF NOT EXISTS public.content_units (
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
);

-- Content translations (language-specific content)
CREATE TABLE IF NOT EXISTS public.content_translations (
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
);

-- Curriculum alignments (country/level-specific)
CREATE TABLE IF NOT EXISTS public.curriculum_alignments (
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
);

-- Learning paths (structured learning sequences)
CREATE TABLE IF NOT EXISTS public.learning_paths (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  universal_id VARCHAR(255) UNIQUE NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  domain VARCHAR(50),
  educational_level TEXT NOT NULL CHECK (educational_level IN ('middle-school', 'high-school', 'university', 'professional')),
  estimated_hours INT,
  skill_tags TEXT[] DEFAULT ARRAY[]::TEXT[],
  prerequisite_path_ids UUID[] DEFAULT ARRAY[]::UUID[] REFERENCES public.learning_paths(id),
  is_certified BOOLEAN DEFAULT FALSE,
  certification_body VARCHAR(255),
  created_by UUID REFERENCES public.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Learning path steps
CREATE TABLE IF NOT EXISTS public.learning_path_steps (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  learning_path_id UUID NOT NULL REFERENCES public.learning_paths(id) ON DELETE CASCADE,
  content_unit_id UUID REFERENCES public.content_units(id),
  step_order INT NOT NULL,
  is_mandatory BOOLEAN DEFAULT TRUE,
  estimated_minutes INT,
  UNIQUE(learning_path_id, step_order)
);

-- User content progress (tracks progress across languages)
CREATE TABLE IF NOT EXISTS public.user_content_progress (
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
);

-- ============================================================================
-- Indexes for Performance
-- ============================================================================

-- Content units indexes
CREATE INDEX IF NOT EXISTS idx_content_units_domain ON public.content_units(domain);
CREATE INDEX IF NOT EXISTS idx_content_units_subject ON public.content_units(subject);
CREATE INDEX IF NOT EXISTS idx_content_units_topic ON public.content_units(topic);
CREATE INDEX IF NOT EXISTS idx_content_units_levels ON public.content_units USING GIN(educational_levels);
CREATE INDEX IF NOT EXISTS idx_content_units_difficulty ON public.content_units(difficulty_score);
CREATE INDEX IF NOT EXISTS idx_content_units_tags ON public.content_units USING GIN(tags);
CREATE INDEX IF NOT EXISTS idx_content_units_featured ON public.content_units(is_featured) WHERE is_featured = TRUE;

-- Content translations indexes
CREATE INDEX IF NOT EXISTS idx_content_translations_unit ON public.content_translations(content_unit_id);
CREATE INDEX IF NOT EXISTS idx_content_translations_language ON public.content_translations(language_code);
CREATE INDEX IF NOT EXISTS idx_content_translations_status ON public.content_translations(translation_status);
CREATE INDEX IF NOT EXISTS idx_content_translations_published ON public.content_translations(translation_status) WHERE translation_status = 'published';

-- Curriculum alignments indexes
CREATE INDEX IF NOT EXISTS idx_curriculum_alignments_country ON public.curriculum_alignments(country_code);
CREATE INDEX IF NOT EXISTS idx_curriculum_alignments_system ON public.curriculum_alignments(curriculum_system);
CREATE INDEX IF NOT EXISTS idx_curriculum_alignments_level ON public.curriculum_alignments(educational_level);
CREATE INDEX IF NOT EXISTS idx_curriculum_alignments_content ON public.curriculum_alignments(content_unit_id);

-- Learning paths indexes
CREATE INDEX IF NOT EXISTS idx_learning_paths_level ON public.learning_paths(educational_level);
CREATE INDEX IF NOT EXISTS idx_learning_paths_domain ON public.learning_paths(domain);
CREATE INDEX IF NOT EXISTS idx_learning_paths_creator ON public.learning_paths(created_by);
CREATE INDEX IF NOT EXISTS idx_learning_paths_certified ON public.learning_paths(is_certified) WHERE is_certified = TRUE;

-- Learning path steps indexes
CREATE INDEX IF NOT EXISTS idx_learning_path_steps_path ON public.learning_path_steps(learning_path_id);
CREATE INDEX IF NOT EXISTS idx_learning_path_steps_content ON public.learning_path_steps(content_unit_id);

-- User progress indexes
CREATE INDEX IF NOT EXISTS idx_user_progress_user ON public.user_content_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_user_progress_content ON public.user_content_progress(content_unit_id);
CREATE INDEX IF NOT EXISTS idx_user_progress_status ON public.user_content_progress(status);
CREATE INDEX IF NOT EXISTS idx_user_progress_language ON public.user_content_progress(language_code);

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================

-- Enable RLS on all new tables
ALTER TABLE public.content_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_translations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.curriculum_alignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_paths ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_path_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_content_progress ENABLE ROW LEVEL SECURITY;

-- RLS Policies for content_units (public read, authenticated write)
DROP POLICY IF EXISTS "Anyone can view published content units" ON public.content_units;
CREATE POLICY "Anyone can view published content units" ON public.content_units FOR SELECT
  USING (published_at IS NOT NULL);

DROP POLICY IF EXISTS "Authenticated users can create content units" ON public.content_units;
CREATE POLICY "Authenticated users can create content units" ON public.content_units FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Users can update own content units" ON public.content_units;
CREATE POLICY "Users can update own content units" ON public.content_units FOR UPDATE
  USING (auth.uid() = created_by);

-- RLS Policies for content_translations
DROP POLICY IF EXISTS "Anyone can view published translations" ON public.content_translations;
CREATE POLICY "Anyone can view published translations" ON public.content_translations FOR SELECT
  USING (translation_status = 'published');

DROP POLICY IF EXISTS "Authenticated users can create translations" ON public.content_translations;
CREATE POLICY "Authenticated users can create translations" ON public.content_translations FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Users can update own translations" ON public.content_translations;
CREATE POLICY "Users can update own translations" ON public.content_translations FOR UPDATE
  USING (auth.uid() = translated_by);

-- RLS Policies for curriculum_alignments (public read)
DROP POLICY IF EXISTS "Anyone can view curriculum alignments" ON public.curriculum_alignments;
CREATE POLICY "Anyone can view curriculum alignments" ON public.curriculum_alignments FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Admin users can manage curriculum alignments" ON public.curriculum_alignments;
CREATE POLICY "Admin users can manage curriculum alignments" ON public.curriculum_alignments FOR ALL
  USING (auth.uid() IS NOT NULL); -- TODO: Add admin role check

-- RLS Policies for learning_paths
DROP POLICY IF EXISTS "Anyone can view published learning paths" ON public.learning_paths;
CREATE POLICY "Anyone can view published learning paths" ON public.learning_paths FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Authenticated users can create learning paths" ON public.learning_paths;
CREATE POLICY "Authenticated users can create learning paths" ON public.learning_paths FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Users can update own learning paths" ON public.learning_paths;
CREATE POLICY "Users can update own learning paths" ON public.learning_paths FOR UPDATE
  USING (auth.uid() = created_by);

-- RLS Policies for learning_path_steps
DROP POLICY IF EXISTS "Anyone can view learning path steps" ON public.learning_path_steps;
CREATE POLICY "Anyone can view learning path steps" ON public.learning_path_steps FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Path creators can manage steps" ON public.learning_path_steps;
CREATE POLICY "Path creators can manage steps" ON public.learning_path_steps FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.learning_paths
      WHERE id = learning_path_steps.learning_path_id
      AND created_by = auth.uid()
    )
  );

-- RLS Policies for user_content_progress
DROP POLICY IF EXISTS "Users can view own progress" ON public.user_content_progress;
CREATE POLICY "Users can view own progress" ON public.user_content_progress FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own progress" ON public.user_content_progress;
CREATE POLICY "Users can insert own progress" ON public.user_content_progress FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own progress" ON public.user_content_progress;
CREATE POLICY "Users can update own progress" ON public.user_content_progress FOR UPDATE
  USING (auth.uid() = user_id);

-- ============================================================================
-- Comments for Documentation
-- ============================================================================

COMMENT ON TABLE public.content_units IS 'Language-agnostic content units that can have multiple translations.';

COMMENT ON TABLE public.content_translations IS 'Language-specific translations of content units.';

COMMENT ON TABLE public.curriculum_alignments IS 'Maps content units to specific country curriculum systems.';

COMMENT ON TABLE public.learning_paths IS 'Structured learning sequences for guided study.';

COMMENT ON TABLE public.learning_path_steps IS 'Individual steps within a learning path.';

COMMENT ON TABLE public.user_content_progress IS 'Tracks user progress across different content units and languages.';

COMMENT ON COLUMN public.content_units.universal_id IS 'Stable identifier that remains the same across all translations of this content.';

COMMENT ON COLUMN public.content_units.educational_levels IS 'Array of educational levels this content applies to.';

COMMENT ON COLUMN public.content_translations.ai_confidence_score IS 'Confidence score for machine translations (0.00 to 1.00). NULL for human translations.';

COMMENT ON COLUMN public.curriculum_alignments.exam_weight IS 'Weight of this content in the exam as a percentage (0-100).';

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
CREATE TABLE IF NOT EXISTS public.books (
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
);

-- User book progress
CREATE TABLE IF NOT EXISTS public.user_book_progress (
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
);

-- User saved books (bookmarks)
CREATE TABLE IF NOT EXISTS public.user_saved_books (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  book_id UUID REFERENCES public.books(id) ON DELETE CASCADE,
  saved_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, book_id)
);

-- Book highlights
CREATE TABLE IF NOT EXISTS public.book_highlights (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  book_id UUID REFERENCES public.books(id) ON DELETE CASCADE,
  chapter_id TEXT,
  text TEXT NOT NULL,
  position INTEGER,
  color TEXT DEFAULT '#fbbf24',
  note TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Book notes
CREATE TABLE IF NOT EXISTS public.book_notes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  book_id UUID REFERENCES public.books(id) ON DELETE CASCADE,
  chapter_id TEXT,
  title TEXT,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- Indexes
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_books_topic ON public.books(topic);
CREATE INDEX IF NOT EXISTS idx_books_status ON public.books(status);
CREATE INDEX IF NOT EXISTS idx_books_slug ON public.books(slug);
CREATE INDEX IF NOT EXISTS idx_user_book_progress_user ON public.user_book_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_user_book_progress_book ON public.user_book_progress(book_id);
CREATE INDEX IF NOT EXISTS idx_user_saved_books_user ON public.user_saved_books(user_id);
CREATE INDEX IF NOT EXISTS idx_user_saved_books_book ON public.user_saved_books(book_id);
CREATE INDEX IF NOT EXISTS idx_book_highlights_user_book ON public.book_highlights(user_id, book_id);
CREATE INDEX IF NOT EXISTS idx_book_notes_user_book ON public.book_notes(user_id, book_id);

-- ============================================================================
-- Row Level Security
-- ============================================================================

ALTER TABLE public.books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_book_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_saved_books ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.book_highlights ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.book_notes ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- Policies
-- ============================================================================

-- Books are publicly readable
DROP POLICY IF EXISTS "Books are publicly readable" ON public.books;
CREATE POLICY "Books are publicly readable" ON public.books
  FOR SELECT USING (true);

-- Only admins can insert/update/delete books (for now)
DROP POLICY IF EXISTS "Only admins can manage books" ON public.books;
CREATE POLICY "Only admins can manage books" ON public.books
  FOR ALL USING (false);

-- Users manage own book progress
DROP POLICY IF EXISTS "Users manage own book progress" ON public.user_book_progress;
CREATE POLICY "Users manage own book progress" ON public.user_book_progress
  FOR ALL USING (auth.uid() = user_id);

-- Users manage own saved books
DROP POLICY IF EXISTS "Users manage own saved books" ON public.user_saved_books;
CREATE POLICY "Users manage own saved books" ON public.user_saved_books
  FOR ALL USING (auth.uid() = user_id);

-- Users manage own highlights
DROP POLICY IF EXISTS "Users manage own highlights" ON public.book_highlights;
CREATE POLICY "Users manage own highlights" ON public.book_highlights
  FOR ALL USING (auth.uid() = user_id);

-- Users manage own notes
DROP POLICY IF EXISTS "Users manage own notes" ON public.book_notes;
CREATE POLICY "Users manage own notes" ON public.book_notes
  FOR ALL USING (auth.uid() = user_id);

-- ============================================================================
-- Comments
-- ============================================================================

COMMENT ON TABLE public.books IS 'Book catalog metadata. Content stored in JSON files.';
COMMENT ON TABLE public.user_book_progress IS 'Per-user reading position and progress for books.';
COMMENT ON TABLE public.user_saved_books IS 'User bookmarks and personal library.';
COMMENT ON TABLE public.book_highlights IS 'Highlighted text and location in book summaries.';
COMMENT ON TABLE public.book_notes IS 'Personal notes linked to books or chapters.';

COMMENT ON COLUMN public.books.slug IS 'URL-friendly identifier for the book.';
COMMENT ON COLUMN public.books.languages IS 'Available summary languages (e.g., en, nl, es).';
COMMENT ON COLUMN public.books.formats IS 'Available summary formats (concise, detailed).';
COMMENT ON COLUMN public.books.cover_config IS 'Custom cover styling (colors, icon).';
COMMENT ON COLUMN public.books.collections IS 'Curated collection names the book belongs to.';
COMMENT ON COLUMN public.books.status IS 'Publication status: draft, published, or withdrawn.';

COMMENT ON COLUMN public.user_book_progress.current_chapter_id IS 'ID of the chapter the user is currently reading.';
COMMENT ON COLUMN public.user_book_progress.progress_percent IS 'Reading progress (0-100).';
COMMENT ON COLUMN public.user_book_progress.selected_language IS 'User preferred language for this book.';
COMMENT ON COLUMN public.user_book_progress.selected_format IS 'User preferred format (concise/detailed).';
COMMENT ON COLUMN public.user_book_progress.is_completed IS 'Whether user has marked book as completed.';

COMMENT ON COLUMN public.book_highlights.color IS 'Highlight color (hex code).';
COMMENT ON COLUMN public.book_highlights.position IS 'Character position in the chapter text.';

-- ============================================================================
-- Trigger for updated_at
-- ============================================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_books_updated_at ON public.books;
CREATE TRIGGER update_books_updated_at
  BEFORE UPDATE ON public.books
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_user_book_progress_updated_at ON public.user_book_progress;
CREATE TRIGGER update_user_book_progress_updated_at
  BEFORE UPDATE ON public.user_book_progress
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_book_notes_updated_at ON public.book_notes;
CREATE TRIGGER update_book_notes_updated_at
  BEFORE UPDATE ON public.book_notes
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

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
ALTER TABLE public.study_sets
ADD COLUMN IF NOT EXISTS source_type TEXT CHECK (source_type IN ('manual', 'book', 'upload', 'path'));

-- Add source book ID field
ALTER TABLE public.study_sets
ADD COLUMN IF NOT EXISTS source_book_id UUID REFERENCES public.books(id) ON DELETE SET NULL;

-- Add source chapters field (array of chapter IDs)
ALTER TABLE public.study_sets
ADD COLUMN IF NOT EXISTS source_chapters TEXT[];

-- Add source language field
ALTER TABLE public.study_sets
ADD COLUMN IF NOT EXISTS source_language TEXT;

-- Add index for book source queries
CREATE INDEX IF NOT EXISTS idx_study_sets_source_book ON public.study_sets(source_book_id);

-- Add index for source type queries
CREATE INDEX IF NOT EXISTS idx_study_sets_source_type ON public.study_sets(source_type);

-- Add comments
COMMENT ON COLUMN public.study_sets.source_type IS 'Source of the study set: manual, book, upload, or learning path';
COMMENT ON COLUMN public.study_sets.source_book_id IS 'ID of the book this set was created from (if applicable)';
COMMENT ON COLUMN public.study_sets.source_chapters IS 'Array of chapter IDs from the source book';
COMMENT ON COLUMN public.study_sets.source_language IS 'Language of the source content';

-- ============================================================================
-- Backward Compatibility Note
-- ============================================================================
-- Existing study sets will have source_type = NULL (treated as manual)
-- New book-generated sets will have source_type = 'book' with source metadata
-- This ensures all existing functionality continues to work unchanged
-- ============================================================================

-- ================================================================
-- SOURCE: supabase/migrations/035_bronnen_bucket.sql
-- ================================================================
-- Create bronnen storage bucket for subject resource files (PDFs, videos, etc.)
-- Public bucket: files are downloadable/previewable by anyone with the link
--
-- NOTE: storage.objects is managed by Supabase and already has RLS enabled,
-- so no ALTER TABLE is needed (it fails with "must be owner of table objects").

INSERT INTO storage.buckets (id, name, public)
VALUES ('bronnen', 'bronnen', true)
ON CONFLICT (id) DO NOTHING;

-- Anyone can read/list public bronnen files
DROP POLICY IF EXISTS "Public read bronnen" ON storage;
CREATE POLICY "Public read bronnen" ON storage.objects FOR SELECT
  USING (bucket_id = 'bronnen');

-- Authenticated users can upload/update/delete bronnen files
DROP POLICY IF EXISTS "Authenticated upload bronnen" ON storage;
CREATE POLICY "Authenticated upload bronnen" ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'bronnen' AND auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Authenticated update bronnen" ON storage;
CREATE POLICY "Authenticated update bronnen" ON storage.objects FOR UPDATE
  USING (bucket_id = 'bronnen' AND auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Authenticated delete bronnen" ON storage;
CREATE POLICY "Authenticated delete bronnen" ON storage.objects FOR DELETE
  USING (bucket_id = 'bronnen' AND auth.role() = 'authenticated');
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
DO $$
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
END $$;

-- 2. error_log.review_status --------------------------------------------------
ALTER TABLE public.error_log DROP CONSTRAINT IF EXISTS error_log_herhaalstatus_check;
ALTER TABLE public.error_log DROP CONSTRAINT IF EXISTS error_log_review_status_check;

UPDATE public.error_log SET review_status = CASE review_status
  WHEN 'nieuw' THEN 'new'
  WHEN 'leren' THEN 'learning'
  WHEN 'herhalen' THEN 'reviewing'
  WHEN 'beheerst' THEN 'mastered'
  ELSE review_status END;

ALTER TABLE public.error_log
  ADD CONSTRAINT error_log_review_status_check
  CHECK (review_status IN ('new', 'learning', 'reviewing', 'mastered'));

-- 3. active_recall_questions.difficulty ---------------------------------------
ALTER TABLE public.active_recall_questions DROP CONSTRAINT IF EXISTS active_recall_questions_difficulty_check;

UPDATE public.active_recall_questions SET difficulty = CASE difficulty
  WHEN 'makkelijk' THEN 'easy'
  WHEN 'gemiddeld' THEN 'medium'
  WHEN 'moeilijk' THEN 'hard'
  ELSE difficulty END;

ALTER TABLE public.active_recall_questions
  ADD CONSTRAINT active_recall_questions_difficulty_check
  CHECK (difficulty IN ('easy', 'medium', 'hard'));

-- 4. spaced_repetition_items --------------------------------------------------
-- (column renames handled above; no constrained values)

-- 5. daily_quiz_questions.difficulty ------------------------------------------
ALTER TABLE public.daily_quiz_questions DROP CONSTRAINT IF EXISTS daily_quiz_questions_moeilijkheid_check;
ALTER TABLE public.daily_quiz_questions DROP CONSTRAINT IF EXISTS daily_quiz_questions_difficulty_check;

UPDATE public.daily_quiz_questions SET difficulty = CASE difficulty
  WHEN 'makkelijk' THEN 'easy'
  WHEN 'gemiddeld' THEN 'medium'
  WHEN 'moeilijk' THEN 'hard'
  ELSE difficulty END;

ALTER TABLE public.daily_quiz_questions
  ADD CONSTRAINT daily_quiz_questions_difficulty_check
  CHECK (difficulty IN ('easy', 'medium', 'hard'));

-- 6. calendar_events.event_type ------------------------------------------------
ALTER TABLE public.calendar_events DROP CONSTRAINT IF EXISTS calendar_events_event_type_check;

UPDATE public.calendar_events SET event_type = CASE event_type
  WHEN 'toets' THEN 'test'
  WHEN 'examen' THEN 'exam'
  WHEN 'huiswerk' THEN 'homework'
  WHEN 'les' THEN 'lesson'
  ELSE event_type END;

ALTER TABLE public.calendar_events
  ADD CONSTRAINT calendar_events_event_type_check
  CHECK (event_type IN ('test', 'exam', 'homework', 'lesson', 'project', 'other'));

-- 7-10. Remaining tables — guarded: some migrations were never applied to
-- every environment, so each block only runs if its table exists.
DO $$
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
END $$;

-- 11. Global catalog subject names -> English (names only, no descriptions) ---
DO $$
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
END $$;

-- Drop the unused teacher column from subjects (subject names only, no teacher data)
ALTER TABLE IF EXISTS public.subjects DROP COLUMN IF EXISTS teacher;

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
CREATE TABLE IF NOT EXISTS public.admin_settings (
  key TEXT PRIMARY KEY,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.admin_settings ENABLE ROW LEVEL SECURITY;
-- Intentionally no policies: only the service role (which bypasses RLS) may
-- read/write admin settings.

-- ─── Book engagement (bookmarks + reading progress, keyed by book slug) ─────
-- user_book_progress/user_saved_books FK to public.books (UUID rows) which the
-- JSON-file book catalog does not populate, so engagement is tracked by slug.
CREATE TABLE IF NOT EXISTS public.user_book_engagement (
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
);

CREATE INDEX IF NOT EXISTS idx_user_book_engagement_user
  ON public.user_book_engagement(user_id);

ALTER TABLE public.user_book_engagement ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own book engagement" ON public.user_book_engagement;
CREATE POLICY "Users manage own book engagement" ON public.user_book_engagement FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ─── Homework items (replaces aether_homework localStorage) ─────────────────
CREATE TABLE IF NOT EXISTS public.homework_items (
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
);

CREATE INDEX IF NOT EXISTS idx_homework_items_user ON public.homework_items(user_id);

ALTER TABLE public.homework_items ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own homework" ON public.homework_items;
CREATE POLICY "Users manage own homework" ON public.homework_items FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ─── Lesson notes (replaces aether_lesson_notes localStorage) ───────────────
CREATE TABLE IF NOT EXISTS public.lesson_notes (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT,
  content TEXT NOT NULL DEFAULT '',
  subject TEXT,
  chapter_id TEXT,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_lesson_notes_user ON public.lesson_notes(user_id);

ALTER TABLE public.lesson_notes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own lesson notes" ON public.lesson_notes;
CREATE POLICY "Users manage own lesson notes" ON public.lesson_notes FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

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
ALTER TABLE public.artisan_queue ALTER COLUMN status DROP DEFAULT;
ALTER TABLE public.artisan_queue ALTER COLUMN status TYPE TEXT;
ALTER TABLE public.artisan_queue ALTER COLUMN status SET DEFAULT 'pending';

DO $$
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
END $$;

-- 2. Ensure all columns the daemon/UI rely on exist --------------------
ALTER TABLE public.artisan_queue ADD COLUMN IF NOT EXISTS error_message TEXT;
ALTER TABLE public.artisan_queue ADD COLUMN IF NOT EXISTS retry_count INTEGER DEFAULT 0;
ALTER TABLE public.artisan_queue ADD COLUMN IF NOT EXISTS card_count INTEGER DEFAULT 0;
ALTER TABLE public.artisan_queue ADD COLUMN IF NOT EXISTS claimed_at TIMESTAMPTZ;
ALTER TABLE public.artisan_queue ADD COLUMN IF NOT EXISTS claimed_by TEXT;

-- 3. Re-publish for Supabase Realtime (lost when the table was recreated)
-- Wrapped in an exception handler: if the role lacks permission on the
-- publication, the migration still succeeds and polling keeps the daemon
-- working (Realtime is a latency optimization, not a requirement).
DO $$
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
END $$;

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
DROP POLICY IF EXISTS "Users can view own and public groups" ON public.groups;
CREATE POLICY "Users can view own and public groups" ON public.groups FOR SELECT
  USING (auth.uid() = created_by OR is_public = TRUE);

DROP POLICY IF EXISTS "Users can insert own groups" ON public.groups;
DROP POLICY IF EXISTS "Users can insert own groups" ON public.groups;
CREATE POLICY "Users can insert own groups" ON public.groups FOR INSERT
  WITH CHECK (auth.uid() = created_by);

DROP POLICY IF EXISTS "Users can update own groups" ON public.groups;
DROP POLICY IF EXISTS "Users can update own groups" ON public.groups;
CREATE POLICY "Users can update own groups" ON public.groups FOR UPDATE
  USING (auth.uid() = created_by)
  WITH CHECK (auth.uid() = created_by);

DROP POLICY IF EXISTS "Users can delete own groups" ON public.groups;
DROP POLICY IF EXISTS "Users can delete own groups" ON public.groups;
CREATE POLICY "Users can delete own groups" ON public.groups FOR DELETE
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
DROP POLICY IF EXISTS "Users manage own canvases" ON public.canvas_boards;
CREATE POLICY "Users manage own canvases" ON public.canvas_boards FOR ALL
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
DROP POLICY IF EXISTS "Users manage own profile" ON public.user_profiles;
CREATE POLICY "Users manage own profile" ON public.user_profiles FOR ALL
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
DROP POLICY IF EXISTS "Users manage own study set progress" ON public.study_set_progress;
CREATE POLICY "Users manage own study set progress" ON public.study_set_progress FOR ALL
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
DROP POLICY IF EXISTS "Users manage own subject analytics" ON public.subject_analytics;
CREATE POLICY "Users manage own subject analytics" ON public.subject_analytics FOR ALL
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
DROP POLICY IF EXISTS "Users manage own decks" ON public.decks;
CREATE POLICY "Users manage own decks" ON public.decks FOR ALL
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
DROP POLICY IF EXISTS "Users manage cards in own decks" ON public.cards;
CREATE POLICY "Users manage cards in own decks" ON public.cards FOR ALL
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
DROP POLICY IF EXISTS "Authenticated users can read lessons" ON public.lessons;
CREATE POLICY "Authenticated users can read lessons" ON public.lessons FOR SELECT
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
DROP POLICY IF EXISTS "Authenticated users can read leerset pages" ON public.leerset_pages;
CREATE POLICY "Authenticated users can read leerset pages" ON public.leerset_pages FOR SELECT
  TO authenticated
  USING (true);
-- Intentionally no INSERT/UPDATE/DELETE policies: service-role only.

-- ================================================================
-- SOURCE: supabase/migrations/040_bronnen_bucket_lockdown.sql
-- ================================================================
-- ============================================================================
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

DROP POLICY IF EXISTS "Authenticated upload bronnen" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated update bronnen" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated delete bronnen" ON storage.objects;

-- No replacement policies: authenticated/anon clients can SELECT (public
-- read policy from 035 remains) but cannot write. Service role bypasses
-- RLS and is used by the admin API route.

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

ALTER TABLE public.tasks
  ADD COLUMN IF NOT EXISTS estimate TEXT,
  ADD COLUMN IF NOT EXISTS tags TEXT;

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

CREATE TABLE IF NOT EXISTS public.agenda_events (
  id TEXT PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  event_type TEXT,
  start_date TIMESTAMPTZ,
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_agenda_events_user ON public.agenda_events(user_id);
CREATE INDEX IF NOT EXISTS idx_agenda_events_start ON public.agenda_events(start_date);

ALTER TABLE public.agenda_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users manage own agenda events" ON public.agenda_events;
DROP POLICY IF EXISTS "Users manage own agenda events" ON public.agenda_events;
CREATE POLICY "Users manage own agenda events" ON public.agenda_events FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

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
DROP POLICY IF EXISTS "Users manage own test items" ON public.test_items;
CREATE POLICY "Users manage own test items" ON public.test_items FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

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
DROP POLICY IF EXISTS "Users manage own error entries" ON public.error_entries;
CREATE POLICY "Users manage own error entries" ON public.error_entries FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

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
INSERT INTO public.study_sets (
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
ON CONFLICT (id) DO NOTHING;

-- ─── cards -> flashcards ────────────────────────────────────────────────────
-- question/answer fall back to front/back (the divergent writers used both).
-- Rows with neither question nor front are skipped (flashcards.question is
-- NOT NULL). number defaults to '' (NOT NULL). order_index backfilled by
-- row order within each deck when missing.
INSERT INTO public.flashcards (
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
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- increment(): generic RPC used by lib/queries/studySets.ts
-- (increment_study_set_views) — referenced by code but defined nowhere.
-- Generic counter bump with identifier whitelist for safety.
-- ============================================================================
CREATE OR REPLACE FUNCTION public.increment(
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
$$;

REVOKE ALL ON FUNCTION public.increment(text, uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.increment(text, uuid, text) TO authenticated;
