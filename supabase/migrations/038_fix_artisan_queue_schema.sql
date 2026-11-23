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
