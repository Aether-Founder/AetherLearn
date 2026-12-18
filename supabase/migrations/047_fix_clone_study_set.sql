-- ============================================================================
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
$$ LANGUAGE plpgsql SECURITY DEFINER;
