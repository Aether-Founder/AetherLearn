-- Migration 056: Allow 'purged' status on artisan_queue
--
-- The artisan webhook (/api/artisan/webhook action='purge') marks queue rows
-- 'purged' after their storage object is deleted, so the daemon never
-- re-downloads freed files. The original CHECK (migration 003) only allowed
-- pending/downloaded/processing/completed/failed.

ALTER TABLE public.artisan_queue
  DROP CONSTRAINT IF EXISTS artisan_queue_status_check;

ALTER TABLE public.artisan_queue
  ADD CONSTRAINT artisan_queue_status_check
  CHECK (status IN ('pending', 'downloaded', 'processing', 'completed', 'failed', 'purged'));
