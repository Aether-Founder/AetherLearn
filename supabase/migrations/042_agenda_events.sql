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
CREATE POLICY "Users manage own agenda events"
  ON public.agenda_events FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
