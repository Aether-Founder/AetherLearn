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
