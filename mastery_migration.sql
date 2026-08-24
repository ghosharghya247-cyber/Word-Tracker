-- ============================================================
--  Word Tracker — Mastery System Migration
--  Run this in: Supabase Dashboard → SQL Editor → New Query
--
--  Adds three columns to public.words:
--    review_count    — total flashcard reviews attempted
--    correct_count   — how many times the user answered "Remembered"
--    last_reviewed_at — timestamp of the most recent review (nullable)
--
--  Mastery level is DERIVED, not stored:
--    New      → review_count = 0
--    Learning → review_count >= 1  AND (rate < 0.6  OR interval < 4)
--    Familiar → rate >= 0.6        AND interval IN [4, 16)
--    Mastered → rate >= 0.8        AND interval >= 16
--
--  where rate = correct_count::float / review_count
--
--  All existing rows get review_count=0, correct_count=0,
--  last_reviewed_at=NULL — meaning every existing word starts as "New",
--  which is honest (no fabricated history).
-- ============================================================

-- 1. Add the new columns with safe defaults (non-breaking for existing rows)
ALTER TABLE public.words
  ADD COLUMN IF NOT EXISTS review_count     INTEGER     NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS correct_count    INTEGER     NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS last_reviewed_at TIMESTAMPTZ          DEFAULT NULL;

-- 2. Add a check constraint so counts never go negative or out of sync
ALTER TABLE public.words
  DROP CONSTRAINT IF EXISTS chk_correct_lte_review;

ALTER TABLE public.words
  ADD CONSTRAINT chk_correct_lte_review
    CHECK (correct_count >= 0 AND review_count >= 0 AND correct_count <= review_count);

-- 3. Index for dashboard stats query (count mastered / learning per user)
--    Uses the derived thresholds so the planner can filter efficiently.
CREATE INDEX IF NOT EXISTS words_mastery_stats_idx
  ON public.words (user_id, review_count, correct_count, review_interval);

-- 4. Verify — run this SELECT to confirm the columns were added:
-- SELECT column_name, data_type, column_default, is_nullable
-- FROM information_schema.columns
-- WHERE table_schema = 'public' AND table_name = 'words'
-- ORDER BY ordinal_position;
