-- Structured catalog content. Reuse the books table from migration 033.
ALTER TABLE public.books ADD COLUMN IF NOT EXISTS subject_area text NOT NULL DEFAULT 'other'
  CHECK (subject_area IN ('arts-humanities', 'business-economics', 'computing', 'health',
    'languages', 'mathematics', 'natural-sciences', 'social-sciences', 'other'));
ALTER TABLE public.books ADD COLUMN IF NOT EXISTS audience text NOT NULL DEFAULT 'general'
  CHECK (audience IN ('school', 'university', 'professional', 'general'));
ALTER TABLE public.books ADD COLUMN IF NOT EXISTS country_code text
  CHECK (country_code IS NULL OR country_code ~ '^[A-Z]{2}$');

DROP POLICY IF EXISTS "Books are publicly readable" ON public.books;
CREATE POLICY "Published books are publicly readable" ON public.books FOR SELECT USING (status = 'published');

CREATE TABLE IF NOT EXISTS public.book_chapters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  book_id uuid NOT NULL REFERENCES public.books(id) ON DELETE CASCADE,
  chapter_key text NOT NULL,
  title text NOT NULL,
  position integer NOT NULL CHECK (position >= 0),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (book_id, chapter_key)
);

CREATE TABLE IF NOT EXISTS public.chapter_content (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chapter_id uuid NOT NULL REFERENCES public.book_chapters(id) ON DELETE CASCADE,
  study_set_id uuid REFERENCES public.study_sets(id) ON DELETE SET NULL,
  language text NOT NULL DEFAULT 'en',
  level text NOT NULL DEFAULT '',
  summary jsonb NOT NULL,
  concepts jsonb NOT NULL DEFAULT '[]'::jsonb,
  mcqs jsonb NOT NULL DEFAULT '[]'::jsonb,
  true_false jsonb NOT NULL DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (chapter_id, language, level),
  CHECK (jsonb_typeof(summary) = 'object'),
  CHECK (jsonb_typeof(concepts) = 'array'),
  CHECK (jsonb_typeof(mcqs) = 'array'),
  CHECK (jsonb_typeof(true_false) = 'array')
);

CREATE INDEX IF NOT EXISTS book_chapters_book_position_idx ON public.book_chapters(book_id, position);
CREATE INDEX IF NOT EXISTS chapter_content_study_set_idx ON public.chapter_content(study_set_id) WHERE study_set_id IS NOT NULL;
ALTER TABLE public.book_chapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chapter_content ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS published_book_chapters ON public.book_chapters;
CREATE POLICY published_book_chapters ON public.book_chapters FOR SELECT USING (
  status = 'published' AND EXISTS (SELECT 1 FROM public.books b WHERE b.id = book_id AND b.status = 'published')
);
DROP POLICY IF EXISTS published_chapter_content ON public.chapter_content;
CREATE POLICY published_chapter_content ON public.chapter_content FOR SELECT USING (
  status = 'published' AND EXISTS (
    SELECT 1 FROM public.book_chapters c JOIN public.books b ON b.id = c.book_id
    WHERE c.id = chapter_id AND b.status = 'published'
  )
);
-- Writes are reserved for the service role used by the catalog importer.
