import type { Word } from '@/types/word'
import { deriveMastery, isWeakWord } from '@/types/word'

// ── Date helpers ──────────────────────────────────────────────────────────────
export function utcDateStr(d: Date): string {
  return d.toISOString().slice(0, 10)
}

export function last30Days(): string[] {
  return Array.from({ length: 30 }, (_, i) => {
    const d = new Date()
    d.setUTCHours(0, 0, 0, 0)
    d.setUTCDate(d.getUTCDate() - (29 - i))
    return utcDateStr(d)
  })
}

// ── Streak calculation ────────────────────────────────────────────────────────
/**
 * Calculates current and longest review streaks from word_reviews rows.
 * Uses UTC dates so timezone doesn't inflate streaks.
 */
export function calculateStreaks(reviewedAts: string[]): { current: number; longest: number } {
  if (reviewedAts.length === 0) return { current: 0, longest: 0 }

  const dates = [...new Set(reviewedAts.map(s => s.slice(0, 10)))].sort()

  // Longest consecutive streak
  let longest = 1
  let run = 1
  for (let i = 1; i < dates.length; i++) {
    const prev = new Date(dates[i - 1] + 'T00:00:00Z').getTime()
    const curr = new Date(dates[i] + 'T00:00:00Z').getTime()
    if (Math.round((curr - prev) / 86_400_000) === 1) {
      run++
      if (run > longest) longest = run
    } else {
      run = 1
    }
  }

  // Current streak — must include today or yesterday to be active
  const todayStr   = utcDateStr(new Date())
  const d = new Date(); d.setUTCDate(d.getUTCDate() - 1)
  const yestStr    = utcDateStr(d)
  const descDates  = [...dates].reverse()
  let current = 0

  if (descDates[0] === todayStr || descDates[0] === yestStr) {
    let expected = descDates[0]
    for (const date of descDates) {
      if (date !== expected) break
      current++
      const exp = new Date(expected + 'T00:00:00Z')
      exp.setUTCDate(exp.getUTCDate() - 1)
      expected = utcDateStr(exp)
    }
  }

  return { current, longest: Math.max(longest, current, dates.length > 0 ? 1 : 0) }
}

// ── Vocabulary growth ─────────────────────────────────────────────────────────
export interface DayBar { date: string; shortLabel: string; count: number }

export function vocabGrowthBars(
  words: { created_at: string }[],
  days: string[]
): DayBar[] {
  const map = new Map<string, number>()
  for (const w of words) {
    const d = w.created_at.slice(0, 10)
    map.set(d, (map.get(d) ?? 0) + 1)
  }
  return days.map(date => ({
    date,
    shortLabel: date.slice(5).replace('-', '/'),
    count: map.get(date) ?? 0,
  }))
}

// ── Review activity bars ──────────────────────────────────────────────────────
export function reviewActivityBars(
  reviews: { reviewed_at: string }[],
  days: string[]
): DayBar[] {
  const map = new Map<string, number>()
  for (const r of reviews) {
    const d = r.reviewed_at.slice(0, 10)
    map.set(d, (map.get(d) ?? 0) + 1)
  }
  return days.map(date => ({
    date,
    shortLabel: date.slice(5).replace('-', '/'),
    count: map.get(date) ?? 0,
  }))
}

// ── Mastery distribution ──────────────────────────────────────────────────────
export interface MasteryDist {
  new: number; learning: number; familiar: number; mastered: number
}
export function masteryDistribution(words: Pick<Word, 'review_count' | 'correct_count' | 'review_interval'>[]): MasteryDist {
  const dist: MasteryDist = { new: 0, learning: 0, familiar: 0, mastered: 0 }
  for (const w of words) dist[deriveMastery(w)]++
  return dist
}

// ── Difficult words ───────────────────────────────────────────────────────────
export interface DifficultWord {
  id: string
  english_word: string
  bengali_translation: string
  review_count: number
  correct_count: number
  forgot_count: number
}
export function difficultWords(
  words: (Pick<Word, 'id' | 'english_word' | 'bengali_translation' | 'review_count' | 'correct_count' | 'review_interval'>)[],
  limit = 5
): DifficultWord[] {
  return words
    .filter(w => w.review_count >= 2)
    .map(w => ({ ...w, forgot_count: w.review_count - w.correct_count }))
    .filter(w => w.forgot_count > 0)
    .sort((a, b) => b.forgot_count - a.forgot_count || b.review_count - a.review_count)
    .slice(0, limit)
}
