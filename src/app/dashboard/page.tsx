import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/utils/supabase/server'
import LogoutButton from '@/components/LogoutButton'
import AddWordForm from '@/components/AddWordForm'
import DailyDiscovery from '@/components/DailyDiscovery'
import NeedsAttention from '@/components/NeedsAttention'
import { deriveMastery, isWeakWord, weakScore } from '@/types/word'
import { calculateStreaks } from '@/lib/progressStats'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: words } = await supabase
    .from('words')
    .select('id, english_word, bengali_translation, next_review_date, review_interval, review_count, correct_count')
    .eq('user_id', user.id)

  const safeWords = words ?? []
  const totalCount = safeWords.length
  const now = new Date().toISOString()
  const dueCount = safeWords.filter((w) => w.next_review_date <= now).length

  // Derive mastery stats from real review data — never fabricated
  const masteredCount = safeWords.filter(
    (w) => deriveMastery({ review_count: w.review_count ?? 0, correct_count: w.correct_count ?? 0, review_interval: w.review_interval }) === 'mastered'
  ).length
  const learningCount = safeWords.filter(
    (w) => deriveMastery({ review_count: w.review_count ?? 0, correct_count: w.correct_count ?? 0, review_interval: w.review_interval }) === 'learning'
  ).length

  const masteryPercentage = totalCount > 0 ? Math.round((masteredCount / totalCount) * 100) : 0

  // Centralized User Learning State Derivation
  type UserLearningState = 'BRAND_NEW' | 'DUE_REVIEWS' | 'ALL_CAUGHT_UP' | 'ALL_MASTERED'

  let userState: UserLearningState = 'BRAND_NEW'
  if (totalCount === 0) {
    userState = 'BRAND_NEW'
  } else if (dueCount > 0) {
    userState = 'DUE_REVIEWS'
  } else if (masteredCount === totalCount && totalCount > 0) {
    userState = 'ALL_MASTERED'
  } else {
    userState = 'ALL_CAUGHT_UP'
  }

  // Fetch review dates for real streak calculation
  const { data: reviewDatesRaw } = await supabase
    .from('word_reviews')
    .select('reviewed_at')
    .eq('user_id', user.id)
    .order('reviewed_at', { ascending: true })

  const reviewDates = (reviewDatesRaw ?? []).map((r) => r.reviewed_at)
  const { current: currentStreak } = calculateStreaks(reviewDates)

  // Weak words: sorted by weakness score, capped at 5 for the dashboard section
  const weakWords = safeWords
    .map((w) => ({ ...w, review_count: w.review_count ?? 0, correct_count: w.correct_count ?? 0 }))
    .filter(isWeakWord)
    .sort((a, b) => weakScore(b) - weakScore(a))
    .slice(0, 5)

  const emailInitial = user.email?.[0]?.toUpperCase() ?? '?'
  const username = user.email?.split('@')[0] ?? 'there'

  return (
    <div className="min-h-screen pb-20" style={{ background: 'var(--parchment)' }}>
      {/* Ambient background glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden -z-10" aria-hidden="true">
        <div className="absolute -top-40 right-0 h-96 w-96 rounded-full opacity-20 blur-3xl"
          style={{ background: 'radial-gradient(circle, #d4a96a 0%, transparent 70%)' }} />
        <div className="absolute top-1/2 -left-20 h-80 w-80 rounded-full opacity-15 blur-3xl"
          style={{ background: 'radial-gradient(circle, #c4855a 0%, transparent 70%)' }} />
      </div>

      {/* ── 1. Header (Clean, spacious, non-intrusive) ── */}
      <header className="sticky top-0 z-40 border-b backdrop-blur-md transition-colors"
        style={{ borderColor: 'var(--border-subtle)', background: 'rgba(253,248,240,0.94)' }}>
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 sm:px-6 py-3">
          {/* Logo */}
          <Link href="/dashboard" className="flex items-center gap-2.5 group focus-visible:outline-2 focus-visible:outline-amber-800 rounded-md">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg shadow-xs"
              style={{ background: 'linear-gradient(135deg, #6a4b22, #4d3618)' }}>
              <svg className="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round"
                  d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            </div>
            <span className="font-serif text-base font-semibold tracking-tight" style={{ color: 'var(--ink-primary)' }}>
              Word Tracker
            </span>
          </Link>

          {/* Navigation & User Controls */}
          <div className="flex items-center gap-3 sm:gap-5">
            <Link
              href="/progress"
              id="nav-progress-link"
              className="flex items-center gap-1.5 text-xs font-medium transition-colors hover:text-[var(--accent-gold)] focus-visible:outline-2 focus-visible:outline-amber-800 rounded-md px-1 py-0.5"
              style={{ color: 'var(--ink-muted)' }}
            >
              <svg className="h-4 w-4 opacity-75" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              <span>Progress</span>
            </Link>

            <div className="h-4 w-[1px]" style={{ background: 'var(--border-warm)' }} aria-hidden="true" />

            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white shadow-xs"
                style={{ background: '#6a4b22' }} title={user.email}>
                {emailInitial}
              </div>
              <span className="hidden md:block text-xs font-medium max-w-[140px] truncate" style={{ color: 'var(--ink-muted)' }}>
                {user.email}
              </span>
            </div>

            <LogoutButton />
          </div>
        </div>
      </header>

      {/* ── Main Container ── */}
      <main className="mx-auto max-w-5xl px-4 sm:px-6 pt-6 sm:pt-8 space-y-7 sm:space-y-8">
        
        {/* Welcome Greeting */}
        <div className="animate-slide-up">
          <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight" style={{ color: 'var(--ink-primary)' }}>
            Welcome back, <span style={{ color: 'var(--accent-gold)' }}>{username}</span>
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm" style={{ color: 'var(--ink-muted)' }}>
            Your personal English → Bengali vocabulary reading companion.
          </p>
        </div>

        {/* ── 2. DOMINANT HERO ACTION BANNER (PRIMARY FOCUS ON HOMEPAGE) ── */}
        <section className="animate-slide-up" aria-label="Primary action area">
          {/* STATE 1: Brand-new user (0 vocabulary) */}
          {userState === 'BRAND_NEW' && (
            <div className="rounded-2xl border p-5 sm:p-7 transition-all duration-200"
              style={{ borderColor: 'var(--border-warm)', background: 'linear-gradient(135deg, #fef8ed 0%, #fcf3df 100%)' }}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-5">
                <div className="flex items-start gap-3.5 sm:gap-4">
                  <div className="flex h-11 w-11 sm:h-12 sm:w-12 flex-shrink-0 items-center justify-center rounded-xl shadow-xs"
                    style={{ background: 'linear-gradient(135deg, #6a4b22, #3d2b22)' }}>
                    <span className="text-xl">🌱</span>
                  </div>
                  <div>
                    <h2 className="font-serif text-lg sm:text-2xl font-bold" style={{ color: 'var(--ink-primary)' }}>
                      Start building your vocabulary.
                    </h2>
                    <p className="mt-0.5 sm:mt-1 text-xs sm:text-sm font-medium" style={{ color: 'var(--ink-secondary)' }}>
                      Add your first word and begin learning.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap sm:flex-nowrap flex-shrink-0 w-full sm:w-auto">
                  <a
                    href="#add-word-section"
                    className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-xs sm:text-sm font-semibold text-white shadow-xs transition-all duration-200 hover:shadow hover:-translate-y-0.5 active:translate-y-0 focus-visible:outline-2 focus-visible:outline-amber-800"
                    style={{ background: 'linear-gradient(135deg, #4d3319, #2b1c0e)' }}
                  >
                    <span>+ Add your first word</span>
                  </a>
                  <a
                    href="#daily-discovery"
                    className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 rounded-xl border px-4 py-3 text-xs font-semibold transition-all duration-200 hover:shadow-xs focus-visible:outline-2 focus-visible:outline-amber-800"
                    style={{ borderColor: 'var(--border-warm)', background: 'var(--parchment-dark)', color: 'var(--ink-primary)' }}
                  >
                    <span>Discover today&apos;s words</span>
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* STATE 2: Words ready for review (DOMINANT CTA) */}
          {userState === 'DUE_REVIEWS' && (
            <div className="rounded-2xl border p-5 sm:p-7 shadow-xs transition-all duration-200"
              style={{ borderColor: '#e6c89c', background: 'linear-gradient(135deg, #fef8ed 0%, #fcf3df 100%)' }}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-5">
                <div className="flex items-start gap-3.5 sm:gap-4">
                  <div className="flex h-11 w-11 sm:h-12 sm:w-12 flex-shrink-0 items-center justify-center rounded-xl shadow-xs"
                    style={{ background: 'linear-gradient(135deg, #6a4b22, #3d2b22)' }}>
                    <svg className="h-5 w-5 sm:h-6 sm:w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round"
                        d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                    </svg>
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="inline-block h-2.5 w-2.5 rounded-full bg-amber-600 animate-pulse" aria-hidden="true" />
                      <h2 className="font-serif text-lg sm:text-2xl font-bold" style={{ color: 'var(--ink-primary)' }}>
                        {dueCount} {dueCount === 1 ? 'word' : 'words'} ready for review
                      </h2>
                    </div>
                    <p className="mt-0.5 sm:mt-1 text-xs sm:text-sm font-medium" style={{ color: 'var(--ink-secondary)' }}>
                      Keep your learning streak going.
                    </p>
                  </div>
                </div>

                <Link
                  href="/flashcards"
                  id="primary-review-cta"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3 sm:py-3.5 text-sm sm:text-base font-semibold text-white shadow-md transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0 flex-shrink-0 focus-visible:outline-2 focus-visible:outline-amber-800"
                  style={{
                    background: 'linear-gradient(135deg, #4d3319, #2b1c0e)',
                    boxShadow: '0 4px 14px rgba(77, 51, 25, 0.22)',
                  }}
                >
                  <span>Start review →</span>
                </Link>
              </div>
            </div>
          )}

          {/* STATE 3: All caught up (0 due) */}
          {userState === 'ALL_CAUGHT_UP' && (
            <div className="rounded-xl border p-4 sm:p-5 transition-all duration-200"
              style={{ borderColor: 'var(--border-subtle)', background: 'rgba(255,252,245,0.85)' }}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl"
                    style={{ background: 'var(--parchment-dark)', color: 'var(--accent-gold)' }}>
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <div>
                    <h2 className="font-serif text-base sm:text-lg font-bold" style={{ color: 'var(--ink-primary)' }}>
                      You&apos;re all caught up.
                    </h2>
                    <p className="text-xs" style={{ color: 'var(--ink-muted)' }}>
                      Nothing is due right now.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 flex-wrap">
                  <a
                    href="#daily-discovery"
                    className="inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-all duration-200 hover:shadow-xs focus-visible:outline-2 focus-visible:outline-amber-800"
                    style={{ borderColor: 'var(--border-warm)', background: 'var(--parchment-dark)', color: 'var(--ink-primary)' }}
                  >
                    <span>Discover new words</span>
                    <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </a>
                  <Link
                    href="/practice"
                    className="inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-all duration-200 hover:shadow-xs focus-visible:outline-2 focus-visible:outline-amber-800"
                    style={{ borderColor: 'var(--border-warm)', background: 'var(--parchment-dark)', color: 'var(--ink-primary)' }}
                  >
                    <span>Practice vocabulary</span>
                    <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                    </svg>
                  </Link>
                </div>
              </div>
            </div>
          )}

          {/* STATE 4: All vocabulary mastered */}
          {userState === 'ALL_MASTERED' && (
            <div className="rounded-xl border p-4 sm:p-5 transition-all duration-200"
              style={{ borderColor: '#a7f3d0', background: 'linear-gradient(135deg, #ecfdf5 0%, #d1fae5 100%)' }}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
                    <span className="text-lg">🏆</span>
                  </div>
                  <div>
                    <h2 className="font-serif text-base sm:text-lg font-bold text-emerald-950">
                      100% Vocabulary Mastered! 🎉
                    </h2>
                    <p className="text-xs font-medium text-emerald-800">
                      You&apos;ve mastered all {totalCount} {totalCount === 1 ? 'word' : 'words'} in your library. Keep expanding your knowledge!
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 flex-wrap">
                  <a
                    href="#add-word-section"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-all duration-200 hover:bg-emerald-900 focus-visible:outline-2 focus-visible:outline-emerald-950"
                  >
                    <span>+ Add new word</span>
                  </a>
                  <Link
                    href="/practice"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3.5 py-2 text-xs font-semibold text-emerald-900 shadow-xs transition-all duration-200 hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-emerald-950"
                  >
                    <span>Practice with Rex AI</span>
                  </Link>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* ── 3. Seamless Progress Strip & Mastery Bar (Borderless, Clean Separation) ── */}
        <section className="animate-slide-up stagger-1 py-3 border-y"
          style={{ borderColor: 'var(--border-subtle)' }} aria-label="Progress metrics">
          
          {/* 5-Metric Strip (Clean 2-column mobile, 5-column inline strip desktop) */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 sm:gap-4 md:gap-0 md:divide-x divide-[var(--border-subtle)] pb-3 mb-3 border-b border-[var(--border-subtle)]">
            
            {/* 1. Total Vocabulary */}
            <div className="flex flex-col justify-between md:px-4 first:pl-0">
              <div className="flex items-center gap-1.5 text-[11px] font-medium" style={{ color: 'var(--ink-muted)' }}>
                <svg className="h-3.5 w-3.5 opacity-70" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
                <span>Vocabulary</span>
              </div>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="font-serif text-lg sm:text-xl font-bold" style={{ color: 'var(--ink-primary)' }}>
                  {totalCount}
                </span>
                <span className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>{totalCount === 1 ? 'word' : 'words'}</span>
              </div>
            </div>

            {/* 2. Mastered */}
            <div className="flex flex-col justify-between md:px-4">
              <div className="flex items-center gap-1.5 text-[11px] font-medium" style={{ color: 'var(--ink-muted)' }}>
                <svg className="h-3.5 w-3.5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>Mastered</span>
              </div>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="font-serif text-lg sm:text-xl font-bold" style={{ color: 'var(--ink-primary)' }}>
                  {masteredCount}
                </span>
                <span className="text-[11px] font-medium text-emerald-700">
                  ({masteryPercentage}%)
                </span>
              </div>
            </div>

            {/* 3. Learning */}
            <div className="flex flex-col justify-between md:px-4">
              <div className="flex items-center gap-1.5 text-[11px] font-medium" style={{ color: 'var(--ink-muted)' }}>
                <svg className="h-3.5 w-3.5 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>Learning</span>
              </div>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="font-serif text-lg sm:text-xl font-bold" style={{ color: 'var(--ink-primary)' }}>
                  {learningCount}
                </span>
                <span className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>active</span>
              </div>
            </div>

            {/* 4. Due Today */}
            <div className="flex flex-col justify-between md:px-4">
              <div className="flex items-center gap-1.5 text-[11px] font-medium" style={{ color: 'var(--ink-muted)' }}>
                <svg className="h-3.5 w-3.5 text-amber-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <span>Due today</span>
              </div>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="font-serif text-lg sm:text-xl font-bold"
                  style={{ color: dueCount > 0 ? 'var(--accent-gold)' : 'var(--ink-primary)' }}>
                  {dueCount}
                </span>
                <span className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>{dueCount === 1 ? 'word' : 'words'}</span>
              </div>
            </div>

            {/* 5. Streak */}
            <div className="flex flex-col justify-between md:px-4 last:pr-0 col-span-2 sm:col-span-1">
              <div className="flex items-center gap-1.5 text-[11px] font-medium" style={{ color: 'var(--ink-muted)' }}>
                <span className="text-xs">🔥</span>
                <span>Streak</span>
              </div>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="font-serif text-lg sm:text-xl font-bold" style={{ color: 'var(--ink-primary)' }}>
                  {currentStreak}
                </span>
                <span className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                  {currentStreak === 1 ? 'day' : 'days'}
                </span>
              </div>
            </div>

          </div>

          {/* Vocabulary Mastery Progress Bar */}
          <div>
            <div className="flex items-center justify-between text-[11px] mb-1">
              <span className="font-medium" style={{ color: 'var(--ink-secondary)' }}>
                Vocabulary mastery
              </span>
              <span className="font-semibold tabular-nums" style={{ color: 'var(--ink-primary)' }}>
                {masteryPercentage}% ({masteredCount} of {totalCount} words)
              </span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={masteryPercentage}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Vocabulary mastery percentage"
              className="h-1.5 w-full rounded-full overflow-hidden"
              style={{ background: 'var(--border-subtle)' }}
            >
              <div
                className="h-full rounded-full transition-all duration-500 ease-out"
                style={{
                  width: `${masteryPercentage}%`,
                  background: 'linear-gradient(90deg, #d4a96a 0%, #10b981 100%)',
                }}
              />
            </div>
          </div>
        </section>

        {/* ── 4. Quick Actions Navigation & Add Word Form ── */}
        <section className="animate-slide-up stagger-2 space-y-5" aria-label="Quick navigation & actions">
          <div className="grid grid-cols-2 md:flex md:items-center justify-between gap-2 sm:gap-2.5 rounded-xl border p-2 sm:p-2.5"
            style={{ borderColor: 'var(--border-subtle)', background: 'rgba(255,252,245,0.6)' }}>
            
            {/* 1. Add word */}
            <a href="#add-word-section" id="action-add-word"
              className="flex items-center gap-2.5 rounded-lg p-2 sm:px-3 sm:py-2 transition-all duration-150 hover:bg-amber-100/40 group focus-visible:outline-2 focus-visible:outline-amber-800"
              style={{ color: 'var(--ink-primary)' }}>
              <div className="flex h-7 w-7 items-center justify-center rounded-md text-amber-900 bg-amber-900/10 flex-shrink-0">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
              </div>
              <div className="min-w-0">
                <span className="font-serif text-xs font-semibold block group-hover:text-[var(--accent-gold)] transition-colors truncate">Add word</span>
                <span className="text-[10px] block truncate" style={{ color: 'var(--ink-muted)' }}>Expand library</span>
              </div>
            </a>

            <div className="hidden md:block h-5 w-[1px]" style={{ background: 'var(--border-subtle)' }} aria-hidden="true" />

            {/* 2. Review (VISUALLY STRONGER THAN OTHERS) */}
            <Link href="/flashcards" id="flashcards-section-link"
              className="flex items-center gap-2.5 rounded-lg p-2 sm:px-3.5 sm:py-2 shadow-xs transition-all duration-150 hover:shadow hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-amber-800"
              style={{ background: 'linear-gradient(135deg, #5c3e21, #362211)', color: '#ffffff' }}>
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-amber-400/20 text-amber-200 flex-shrink-0">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
              </div>
              <div className="min-w-0">
                <span className="font-serif text-xs font-bold block text-white truncate">Review</span>
                <span className="text-[10px] block text-amber-200 truncate">{dueCount > 0 ? `${dueCount} due` : 'Flashcards'}</span>
              </div>
            </Link>

            <div className="hidden md:block h-5 w-[1px]" style={{ background: 'var(--border-subtle)' }} aria-hidden="true" />

            {/* 3. Practice */}
            <Link href="/practice" id="practice-section-link"
              className="flex items-center gap-2.5 rounded-lg p-2 sm:px-3 sm:py-2 transition-all duration-150 hover:bg-amber-100/40 group focus-visible:outline-2 focus-visible:outline-amber-800"
              style={{ color: 'var(--ink-primary)' }}>
              <div className="flex h-7 w-7 items-center justify-center rounded-md text-amber-900 bg-amber-900/10 flex-shrink-0">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              </div>
              <div className="min-w-0">
                <span className="font-serif text-xs font-semibold block group-hover:text-[var(--accent-gold)] transition-colors truncate">Practice</span>
                <span className="text-[10px] block truncate" style={{ color: 'var(--ink-muted)' }}>AI Rex tutor</span>
              </div>
            </Link>

            <div className="hidden md:block h-5 w-[1px]" style={{ background: 'var(--border-subtle)' }} aria-hidden="true" />

            {/* 4. My words */}
            <Link href="/my-words" id="my-words-card"
              className="flex items-center gap-2.5 rounded-lg p-2 sm:px-3 sm:py-2 transition-all duration-150 hover:bg-amber-100/40 group focus-visible:outline-2 focus-visible:outline-amber-800"
              style={{ color: 'var(--ink-primary)' }}>
              <div className="flex h-7 w-7 items-center justify-center rounded-md text-amber-900 bg-amber-900/10 flex-shrink-0">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
              </div>
              <div className="min-w-0">
                <span className="font-serif text-xs font-semibold block group-hover:text-[var(--accent-gold)] transition-colors truncate">My words</span>
                <span className="text-[10px] block truncate" style={{ color: 'var(--ink-muted)' }}>{totalCount} saved →</span>
              </div>
            </Link>

          </div>

          {/* Add Word Form */}
          <div id="add-word-section">
            <AddWordForm />
          </div>
        </section>

        {/* ── 5. Compact Daily Discovery Table ── */}
        <div className="animate-slide-up stagger-3">
          <DailyDiscovery />
        </div>

        {/* ── 6. Needs Attention (Secondary Content) ── */}
        {weakWords.length > 0 && (
          <div className="animate-slide-up stagger-4">
            <NeedsAttention weakWords={weakWords} />
          </div>
        )}

      </main>
    </div>
  )
}
