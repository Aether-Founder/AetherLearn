-- Migration 054: usage_events for free-tier quota tracking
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
);

CREATE INDEX IF NOT EXISTS idx_usage_events_user_feature
  ON public.usage_events(user_id, feature, created_at);

ALTER TABLE public.usage_events ENABLE ROW LEVEL SECURITY;

-- Users can read their own usage; writes go through the service role only
-- (lib/usage.ts recordUsageEvent), so no INSERT policy for clients.
DROP POLICY IF EXISTS "Users read own usage events" ON public.usage_events;
CREATE POLICY "Users read own usage events"
  ON public.usage_events FOR SELECT
  USING (auth.uid() = user_id);
