export interface Word {
  id: string
  user_id: string
  english_word: string
  bengali_translation: string
  created_at: string
  next_review_date: string
  review_interval: number
  synonyms: string[] | null
  antonyms: string[] | null
  // Mastery tracking (added via mastery_migration.sql)
  review_count: number
  correct_count: number
  last_reviewed_at: string | null
}

// ── Mastery levels ─────────────────────────────────────────────────────────
export type MasteryLevel = 'new' | 'learning' | 'familiar' | 'mastered'

/**
 * Derives a word's mastery level from its review statistics.
 * This is a pure function — mastery is NEVER stored in the database.
 *
 * Rules:
 *   new      — never reviewed (review_count = 0)
 *   learning — reviewed but accuracy < 60% OR interval still short (< 4 days)
 *   familiar — accuracy ≥ 60% AND interval in [4, 16) days
 *   mastered — accuracy ≥ 80% AND interval ≥ 16 days
 */
export function deriveMastery(word: Pick<Word, 'review_count' | 'correct_count' | 'review_interval'>): MasteryLevel {
  const { review_count, correct_count, review_interval } = word

  if (review_count === 0) return 'new'

  const accuracy = correct_count / review_count   // 0.0 – 1.0

  if (accuracy >= 0.8 && review_interval >= 16) return 'mastered'
  if (accuracy >= 0.6 && review_interval >= 4)  return 'familiar'
  return 'learning'
}

/**
 * Returns the review accuracy as a percentage (0–100),
 * or null if the word has never been reviewed.
 */
export function reviewAccuracy(word: Pick<Word, 'review_count' | 'correct_count'>): number | null {
  if (word.review_count === 0) return null
  return Math.round((word.correct_count / word.review_count) * 100)
}

// ── Weak-word detection ────────────────────────────────────────────────────
/**
 * A word is considered WEAK when ALL three conditions hold:
 *
 *   1. review_count >= 3           — not a brand-new word; we need enough data
 *   2. failure_rate > 0.40         — failed more than 40 % of reviews
 *                                    failure_rate = (review_count - correct_count) / review_count
 *   3. review_interval <= 4        — interval is still short (not recovering via SRS)
 *
 * Rationale:
 *   - Condition 1 prevents triggering on one unlucky "Again" after a first review.
 *   - Condition 2 means the word is genuinely difficult, not just occasionally forgotten.
 *   - Condition 3 excludes words that were hard but have since recovered (long interval).
 *
 * This is a deterministic, data-only rule — no ML, no AI guessing.
 */
export function isWeakWord(word: Pick<Word, 'review_count' | 'correct_count' | 'review_interval'>): boolean {
  const { review_count, correct_count, review_interval } = word
  if (review_count < 3) return false
  const failureRate = (review_count - correct_count) / review_count
  return failureRate > 0.40 && review_interval <= 4
}

/**
 * Returns a numeric score for sorting: higher = weaker.
 * Primary: failure rate (descending).
 * Secondary: review_count (descending) — more evidence = more signal.
 */
export function weakScore(word: Pick<Word, 'review_count' | 'correct_count'>): number {
  if (word.review_count === 0) return 0
  const failureRate = (word.review_count - word.correct_count) / word.review_count
  // Scale failure rate by 1000 to make it the dominant sort key; review_count is a tiebreaker
  return failureRate * 1000 + word.review_count
}

