-- ============================================================
--  Word Tracker — Review History Migration
--  Run AFTER mastery_migration.sql.
--
--  Creates word_reviews table for per-review history.
--  This enables:
--    • Daily review-activity charts on the /progress page
--    • Current and longest streak calculation
--    • Per-rating breakdown (again / hard / good / easy)
--
--  Existing data is NOT affected — the words table counters
--  (review_count, correct_count) remain the source of truth
--  for mastery derivation. word_reviews is additive history only.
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

-- ── RLS ──────────────────────────────────────────────────────────────────────
ALTER TABLE public.word_reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "word_reviews_select_own"
  ON public.word_reviews FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "word_reviews_insert_own"
  ON public.word_reviews FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- No UPDATE or DELETE policies — history is append-only.

-- ── Indexes ───────────────────────────────────────────────────────────────────
-- Fast per-user date range queries (for activity charts + streaks)
CREATE INDEX IF NOT EXISTS word_reviews_user_date_idx
  ON public.word_reviews (user_id, reviewed_at DESC);

-- Fast per-word history lookup (for difficult-word detail)
CREATE INDEX IF NOT EXISTS word_reviews_word_idx
  ON public.word_reviews (word_id, reviewed_at DESC);
