-- Track when a book was bookmarked so "first saved book" is deterministic
-- across devices (created_at reflects first engagement of any kind).
ALTER TABLE public.user_book_engagement
  ADD COLUMN IF NOT EXISTS bookmarked_at TIMESTAMPTZ;

-- Backfill: rows currently bookmarked get their last update time as a best guess
UPDATE public.user_book_engagement
  SET bookmarked_at = updated_at
  WHERE is_bookmarked = TRUE AND bookmarked_at IS NULL;
