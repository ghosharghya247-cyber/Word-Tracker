import React from 'react'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/utils/supabase/server'
import { deriveMastery } from '@/types/word'
import {
  last30Days, vocabGrowthBars, reviewActivityBars,
  masteryDistribution, difficultWords, calculateStreaks,
  type DayBar,
} from '@/lib/progressStats'

// ── Inline bar chart (pure CSS, no JS, no library) ───────────────────────────
function BarChart({ bars, color, emptyMsg }: {
  bars: DayBar[]
  color: string
  emptyMsg?: string
}) {
  const maxVal = Math.max(...bars.map(b => b.count), 1)
  const hasData = bars.some(b => b.count > 0)

  if (!hasData && emptyMsg) {
    return (
      <div className="flex items-center justify-center h-28 rounded-xl border border-dashed text-sm"
        style={{ borderColor: 'var(--border-warm)', color: 'var(--ink-muted)' }}>
        {emptyMsg}
      </div>
    )
  }

  // Show x-axis labels only at positions 0, ~14, 29
  const labelIdx = new Set([0, Math.floor(bars.length / 2), bars.length - 1])

  return (
    <div>
      <div className="flex items-end gap-px h-28">
        {bars.map((bar, i) => (
          <div key={bar.date} className="flex flex-1 flex-col items-center justify-end gap-0"
            title={`${bar.date}: ${bar.count}`}>
            <div
              className="w-full rounded-t-sm transition-all"
              style={{
                height: bar.count > 0 ? `${Math.max((bar.count / maxVal) * 100, 4)}%` : '2px',
                background: bar.count > 0 ? color : 'var(--border-subtle)',
                opacity: bar.count > 0 ? 1 : 0.4,
              }}
            />
          </div>
        ))}
      </div>
      {/* X-axis labels */}
      <div className="flex mt-1" style={{ position: 'relative' }}>
        {bars.map((bar, i) => (
          <div key={bar.date} className="flex-1 text-center">
            {labelIdx.has(i) && (
              <span className="text-[9px]" style={{ color: 'var(--ink-muted)' }}>
                {bar.shortLabel}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

// ── Mastery distribution bar ──────────────────────────────────────────────────
function MasteryBar({ dist, total }: {
  dist: { new: number; learning: number; familiar: number; mastered: number }
  total: number
}) {
  const segments = [
    { key: 'new',      label: 'New',      count: dist.new,      color: '#94a3b8' },
    { key: 'learning', label: 'Learning', count: dist.learning, color: '#f59e0b' },
    { key: 'familiar', label: 'Familiar', count: dist.familiar, color: '#38bdf8' },
    { key: 'mastered', label: 'Mastered', count: dist.mastered, color: '#10b981' },
  ] as const

  if (total === 0) {
    return (
      <div className="text-sm text-center py-4" style={{ color: 'var(--ink-muted)' }}>
        No words yet — add some to your library
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {/* Segmented bar */}
      <div className="flex h-5 rounded-full overflow-hidden gap-px">
        {segments.map(s => s.count > 0 && (
          <div key={s.key}
            style={{ width: `${(s.count / total) * 100}%`, background: s.color }}
            title={`${s.label}: ${s.count}`}
          />
        ))}
      </div>
      {/* Legend */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {segments.map(s => (
          <div key={s.key} className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 flex-shrink-0 rounded-full" style={{ background: s.color }} />
            <span className="text-xs" style={{ color: 'var(--ink-muted)' }}>
              {s.label}
            </span>
            <span className="ml-auto text-xs font-semibold tabular-nums" style={{ color: 'var(--ink-primary)' }}>
              {s.count}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── Section wrapper ───────────────────────────────────────────────────────────
function Section({ title, sub, children }: {
  title: string; sub?: string; children: React.ReactNode
}) {
  return (
    <div className="animate-slide-up rounded-2xl border px-5 py-5"
      style={{ borderColor: 'var(--border-warm)', background: 'rgba(255,252,245,0.88)' }}>
      <div className="mb-4">
        <h2 className="font-serif text-base font-bold" style={{ color: 'var(--ink-primary)' }}>{title}</h2>
        {sub && <p className="mt-0.5 text-xs" style={{ color: 'var(--ink-muted)' }}>{sub}</p>}
      </div>
      {children}
    </div>
  )
}

// ════════════════════════════════════════════════════════════════════════════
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

  // ── Compute stats ─────────────────────────────────────────────────────────
  const totalWords      = words.length
  const dist            = masteryDistribution(words)
  const totalReviews    = words.reduce((s, w) => s + w.review_count, 0)
  const totalCorrect    = words.reduce((s, w) => s + w.correct_count, 0)
  const accuracy        = totalReviews > 0 ? Math.round((totalCorrect / totalReviews) * 100) : null
  const { current: currentStreak, longest: longestStreak } = calculateStreaks(allDates)
  const days            = last30Days()
  const vocabBars       = vocabGrowthBars(words, days)
  const activityBars    = reviewActivityBars(recentReviews, days)
  const hardWords       = difficultWords(words)

  const emailInitial = user.email?.[0]?.toUpperCase() ?? '?'

  // ── Overview stat cards ───────────────────────────────────────────────────
  const overviewStats = [
    {
      label: 'Total words',
      value: totalWords,
      icon: '📚',
      sub: null,
    },
    {
      label: 'Mastered',
      value: dist.mastered,
      icon: '🏆',
      sub: totalWords > 0 ? `${Math.round((dist.mastered / totalWords) * 100)}% of library` : null,
    },
    {
      label: 'Currently learning',
      value: dist.learning + dist.familiar,
      icon: '📖',
      sub: dist.familiar > 0 ? `${dist.familiar} familiar` : null,
    },
    {
      label: 'Reviews done',
      value: totalReviews,
      icon: '🔄',
      sub: null,
    },
    {
      label: 'Accuracy',
      value: accuracy !== null ? `${accuracy}%` : '—',
      icon: '🎯',
      sub: accuracy !== null ? `${totalCorrect} correct` : 'No reviews yet',
    },
    {
      label: 'Current streak',
      value: currentStreak,
      icon: '🔥',
      sub: longestStreak > currentStreak ? `Best: ${longestStreak} days` : longestStreak > 0 ? 'Personal best!' : null,
    },
  ]

  return (
    <div className="min-h-screen" style={{ background: 'var(--parchment)' }}>
      {/* Ambient blobs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden -z-10">
        <div className="absolute -top-32 -right-32 h-96 w-96 rounded-full opacity-25 blur-3xl"
          style={{ background: 'radial-gradient(circle, #d4a96a 0%, transparent 70%)' }} />
        <div className="absolute top-1/3 -left-20 h-64 w-64 rounded-full opacity-15 blur-3xl"
          style={{ background: 'radial-gradient(circle, #b07c3a 0%, transparent 70%)' }} />
      </div>

      {/* Navbar */}
      <header className="sticky top-0 z-40 border-b backdrop-blur-xl"
        style={{ borderColor: 'var(--border-warm)', background: 'rgba(253,248,240,0.88)' }}>
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
          <Link href="/dashboard"
            className="flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium shadow-warm-sm transition-all duration-200 hover:shadow-warm"
            style={{ borderColor: 'var(--border-warm)', background: 'var(--parchment)', color: 'var(--ink-secondary)' }}>
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Dashboard
          </Link>

          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg shadow-warm-sm"
              style={{ background: 'linear-gradient(135deg, #6a4b22, #3d2b22)' }}>
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="white" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            <span className="font-serif text-sm font-semibold" style={{ color: 'var(--ink-primary)' }}>Progress</span>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white shadow-warm-sm"
              style={{ background: 'linear-gradient(135deg, #6a4b22, #3d2b22)' }}>
              {emailInitial}
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-10 space-y-5">

        {/* Page title */}
        <div className="animate-slide-up">
          <h1 className="font-serif text-3xl font-bold" style={{ color: 'var(--ink-primary)' }}>
            Your Progress 📊
          </h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--ink-muted)' }}>
            All statistics are derived from your actual review history — nothing is estimated.
          </p>
        </div>

        {/* ── Overview stats ──────────────────────────────────────────────── */}
        <div className="animate-slide-up stagger-1 grid grid-cols-2 sm:grid-cols-3 gap-3">
          {overviewStats.map(stat => (
            <div key={stat.label}
              className="rounded-2xl border p-4 transition-all duration-300 hover:shadow-warm hover:-translate-y-0.5"
              style={{ borderColor: 'var(--border-warm)', background: 'rgba(255,252,245,0.88)' }}>
              <div className="mb-1.5 text-xl">{stat.icon}</div>
              <div className="font-serif text-2xl font-bold" style={{ color: 'var(--ink-primary)' }}>
                {stat.value}
              </div>
              <div className="mt-0.5 text-xs" style={{ color: 'var(--ink-muted)' }}>{stat.label}</div>
              {stat.sub && (
                <div className="mt-1 text-[10px] font-medium" style={{ color: 'var(--accent-gold)' }}>
                  {stat.sub}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* ── Vocabulary growth ───────────────────────────────────────────── */}
        <Section
          title="Vocabulary Growth"
          sub="Words added per day — last 30 days"
        >
          <BarChart
            bars={vocabBars}
            color="linear-gradient(to top, #8a6b55, #b07c3a)"
            emptyMsg="No words added yet"
          />
          <p className="mt-3 text-xs text-right" style={{ color: 'var(--ink-muted)' }}>
            Total: <strong style={{ color: 'var(--ink-primary)' }}>{totalWords}</strong> words in library
          </p>
        </Section>

        {/* ── Review activity ─────────────────────────────────────────────── */}
        <Section
          title="Review Activity"
          sub="Flashcard reviews per day — last 30 days"
        >
          <BarChart
            bars={activityBars}
            color="linear-gradient(to top, #5c4234, #8a6b55)"
            emptyMsg={allDates.length === 0
              ? 'No review history yet — start a flashcard session to track daily activity'
              : 'No reviews in the last 30 days'}
          />
          {totalReviews > 0 && (
            <p className="mt-3 text-xs text-right" style={{ color: 'var(--ink-muted)' }}>
              All-time reviews: <strong style={{ color: 'var(--ink-primary)' }}>{totalReviews}</strong>
            </p>
          )}
        </Section>

        {/* ── Mastery distribution ────────────────────────────────────────── */}
        <Section title="Mastery Distribution" sub="How your vocabulary is progressing">
          <MasteryBar dist={dist} total={totalWords} />
        </Section>

        {/* ── Difficult words ─────────────────────────────────────────────── */}
        <Section
          title="Most Difficult Words"
          sub="Words you've forgotten the most — click to review in My Words"
        >
          {hardWords.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-6 text-center">
              <span className="text-3xl">🌟</span>
              <p className="text-sm font-serif font-semibold" style={{ color: 'var(--ink-primary)' }}>
                No difficult words yet
              </p>
              <p className="text-xs max-w-xs" style={{ color: 'var(--ink-muted)' }}>
                Words need at least 2 reviews with at least one miss to appear here.
              </p>
            </div>
          ) : (
            <div className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
              {hardWords.map((w, i) => {
                const failPct = Math.round((w.forgot_count / w.review_count) * 100)
                return (
                  <Link
                    key={w.id}
                    href={`/my-words#${w.id}`}
                    className="flex items-center gap-4 py-3 transition-colors duration-150 hover:bg-amber-50/40 -mx-5 px-5 first:-mt-1"
                  >
                    {/* Rank */}
                    <span className="flex-shrink-0 w-5 text-center text-xs font-bold tabular-nums"
                      style={{ color: 'var(--border-warm)' }}>
                      {i + 1}
                    </span>

                    {/* Word */}
                    <div className="flex-1 min-w-0">
                      <span className="font-serif font-semibold text-sm" style={{ color: 'var(--ink-primary)' }}>
                        {w.english_word}
                      </span>
                      <span className="mx-1.5 text-xs" style={{ color: 'var(--border-warm)' }}>→</span>
                      <span className="text-sm" style={{ color: 'var(--accent-gold)' }}>
                        {w.bengali_translation}
                      </span>
                    </div>

                    {/* Failure bar */}
                    <div className="hidden sm:block flex-shrink-0 w-20">
                      <div className="h-1.5 w-full rounded-full overflow-hidden" style={{ background: 'var(--border-subtle)' }}>
                        <div className="h-full rounded-full"
                          style={{
                            width: `${failPct}%`,
                            background: failPct >= 70 ? '#c0392b' : failPct >= 50 ? '#e07050' : '#e0a080',
                          }}
                        />
                      </div>
                    </div>

                    {/* Stats */}
                    <div className="flex-shrink-0 text-right">
                      <div className="text-xs font-bold tabular-nums" style={{ color: '#8b2b2b' }}>
                        {w.forgot_count} miss{w.forgot_count !== 1 ? 'es' : ''}
                      </div>
                      <div className="text-[10px]" style={{ color: 'var(--ink-muted)' }}>
                        {w.correct_count}/{w.review_count} correct
                      </div>
                    </div>

                    {/* Chevron */}
                    <svg className="h-3.5 w-3.5 flex-shrink-0" fill="none" viewBox="0 0 24 24"
                      stroke="currentColor" strokeWidth={2} style={{ color: 'var(--border-warm)' }}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                    </svg>
                  </Link>
                )
              })}
            </div>
          )}
        </Section>

      </main>
    </div>
  )
}
