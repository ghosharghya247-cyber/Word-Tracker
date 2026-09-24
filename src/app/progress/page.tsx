import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import ProgressDashboard from '@/components/ProgressDashboard'
import { last30Days, vocabGrowthBars, reviewActivityBars, calculateStreaks } from '@/lib/progressStats'

export default async function ProgressPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // ── Fetch words ───────────────────────────────────────────────────────────
  const { data: wordsRaw } = await supabase
    .from('words')
    .select('id, english_word, bengali_translation, review_count, correct_count, review_interval, created_at')
    .eq('user_id', user.id)

  const words = (wordsRaw ?? []).map(w => ({
    ...w,
    review_count: w.review_count ?? 0,
    correct_count: w.correct_count ?? 0,
  }))

  // ── Fetch review history (last 30 days for chart) ─────────────────────────
  const thirtyDaysAgo = new Date(Date.now() - 30 * 86_400_000).toISOString()

  const { data: recentReviewsRaw } = await supabase
    .from('word_reviews')
    .select('reviewed_at')
    .eq('user_id', user.id)
    .gte('reviewed_at', thirtyDaysAgo)
    .order('reviewed_at', { ascending: true })

  // ── All review dates for streak calculation ───────────────────────────────
  const { data: allDatesRaw } = await supabase
    .from('word_reviews')
    .select('reviewed_at')
    .eq('user_id', user.id)
    .order('reviewed_at', { ascending: true })

  const recentReviews = recentReviewsRaw ?? []
  const allDates = (allDatesRaw ?? []).map(r => r.reviewed_at)

  const { current: currentStreak, longest: longestStreak } = calculateStreaks(allDates)
  const days = last30Days()
  const vocabBars = vocabGrowthBars(words, days)
  const activityBars = reviewActivityBars(recentReviews, days)

  return <ProgressDashboard words={words} vocabBars={vocabBars} activityBars={activityBars} currentStreak={currentStreak} longestStreak={longestStreak} />
}
