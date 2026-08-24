-- ============================================================
--  Word Tracker — words table
--  Run this in: Supabase Dashboard → SQL Editor → New Query
-- ============================================================

-- 1. Create the table
CREATE TABLE IF NOT EXISTS public.words (
  id              UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id         UUID        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  english_word    TEXT        NOT NULL,
  bengali_translation TEXT    NOT NULL,
  created_at      TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  next_review_date TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  review_interval INTEGER     DEFAULT 1 NOT NULL
);

-- 2. Enable Row Level Security
ALTER TABLE public.words ENABLE ROW LEVEL SECURITY;

-- 3. RLS Policies (users can only touch their own rows)
CREATE POLICY "words_select_own"
  ON public.words FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "words_insert_own"
  ON public.words FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "words_update_own"
  ON public.words FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "words_delete_own"
  ON public.words FOR DELETE
  USING (auth.uid() = user_id);

-- 4. Indexes for common query patterns
CREATE INDEX IF NOT EXISTS words_user_id_idx
  ON public.words (user_id);

CREATE INDEX IF NOT EXISTS words_next_review_date_idx
  ON public.words (user_id, next_review_date ASC);


-- ============================================================
--  SRS Flashcard Queries  (used by /flashcards route)
-- ============================================================

-- Q1: Fetch all words due for review (next_review_date <= NOW())
--     Ordered by next_review_date ASC so the most overdue words come first.
--     NO alphabetical sorting — SRS insertion order is preserved.
SELECT *
FROM   public.words
WHERE  user_id          = auth.uid()
  AND  next_review_date <= NOW()
ORDER  BY next_review_date ASC;


-- Q2: "Remembered" — double the interval, push next_review_date forward.
--     PostgreSQL evaluates all RHS expressions using the OLD column values,
--     so (review_interval * 2) in the date expression uses the pre-update
--     value, giving us the new (doubled) interval as the gap.
UPDATE public.words
SET
  review_interval  = review_interval * 2,
  next_review_date = NOW() + (review_interval * 2 * INTERVAL '1 day')
WHERE id      = '<word_id>'   -- replace with actual UUID at runtime
  AND user_id = auth.uid();


-- Q3: "Forgot" — reset interval to 1, schedule review for tomorrow.
UPDATE public.words
SET
  review_interval  = 1,
  next_review_date = NOW() + INTERVAL '1 day'
WHERE id      = '<word_id>'   -- replace with actual UUID at runtime
  AND user_id = auth.uid();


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


-- ============================================================
--  Add synonyms & antonyms columns to the words table
--  Run this in: Supabase Dashboard → SQL Editor → New Query
-- ============================================================

ALTER TABLE public.words
  ADD COLUMN IF NOT EXISTS synonyms TEXT[] DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS antonyms TEXT[] DEFAULT '{}';

-- ============================================================
--  word_reviews table
--  Tracks individual review events for historical analytics & streaks.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.word_reviews (
  id                UUID        DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id           UUID        NOT NULL REFERENCES auth.users(id)   ON DELETE CASCADE,
  word_id           UUID        NOT NULL REFERENCES public.words(id)  ON DELETE CASCADE,
  rating            TEXT        NOT NULL CHECK (rating IN ('again', 'hard', 'good', 'easy')),
  reviewed_at       TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  previous_interval INTEGER     NOT NULL,
  new_interval      INTEGER     NOT NULL
);

ALTER TABLE public.word_reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "word_reviews_select_own"
  ON public.word_reviews FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "word_reviews_insert_own"
  ON public.word_reviews FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS word_reviews_user_date_idx
  ON public.word_reviews (user_id, reviewed_at DESC);

CREATE INDEX IF NOT EXISTS word_reviews_word_idx
  ON public.word_reviews (word_id, reviewed_at DESC);

