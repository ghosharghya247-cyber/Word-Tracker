-- ============================================================
--  daily_discovery table
--  Caches the AI-generated daily words per user per day.
--  Run this in: Supabase Dashboard → SQL Editor → New Query
-- ============================================================

CREATE TABLE IF NOT EXISTS public.daily_discovery (
  id             UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id        UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  discovery_date DATE        NOT NULL,                        -- YYYY-MM-DD (UTC)
  words          JSONB       NOT NULL,                        -- array of DiscoveredWord objects
  created_at     TIMESTAMPTZ DEFAULT NOW() NOT NULL,

  -- One set of 5 words per user per day
  UNIQUE (user_id, discovery_date)
);

-- Enable Row Level Security
ALTER TABLE public.daily_discovery ENABLE ROW LEVEL SECURITY;

-- RLS: users can only read/write their own rows
CREATE POLICY "daily_discovery_select_own"
  ON public.daily_discovery FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "daily_discovery_insert_own"
  ON public.daily_discovery FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "daily_discovery_update_own"
  ON public.daily_discovery FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Index for fast date lookups
CREATE INDEX IF NOT EXISTS daily_discovery_user_date_idx
  ON public.daily_discovery (user_id, discovery_date DESC);
