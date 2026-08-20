import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/utils/supabase/server'
import LogoutButton from '@/components/LogoutButton'
import AddWordForm from '@/components/AddWordForm'
import DailyDiscovery from '@/components/DailyDiscovery'
import type { Word } from '@/types/word'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: words } = await supabase
    .from('words').select('id, next_review_date').eq('user_id', user.id)

  const safeWords: Pick<Word, 'id' | 'next_review_date'>[] = words ?? []
  const totalCount = safeWords.length
  const now = new Date().toISOString()
  const dueCount = safeWords.filter((w) => w.next_review_date <= now).length

  const emailInitial = user.email?.[0]?.toUpperCase() ?? '?'
  const username = user.email?.split('@')[0] ?? 'there'

  return (
    <div className="min-h-screen" style={{ background: 'var(--parchment)' }}>
      {/* Ambient warm blobs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden -z-10">
        <div className="absolute -top-32 -right-32 h-96 w-96 rounded-full opacity-30 blur-3xl"
          style={{ background: 'radial-gradient(circle, #d4a96a 0%, transparent 70%)' }} />
        <div className="absolute top-1/3 -left-20 h-72 w-72 rounded-full opacity-20 blur-3xl"
          style={{ background: 'radial-gradient(circle, #c4855a 0%, transparent 70%)' }} />
        <div className="absolute bottom-0 right-1/3 h-64 w-64 rounded-full opacity-25 blur-3xl"
          style={{ background: 'radial-gradient(circle, #b8943a 0%, transparent 70%)' }} />
      </div>

      {/* ── Navbar ── */}
      <header className="sticky top-0 z-40 border-b backdrop-blur-xl"
        style={{ borderColor: 'var(--border-warm)', background: 'rgba(253,248,240,0.85)' }}>
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
          {/* Logo */}
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl shadow-warm-sm"
              style={{ background: 'linear-gradient(135deg, #6a4b22, #3d2b22)' }}>
              <svg className="h-4.5 w-4.5 text-parchment-100" fill="none" viewBox="0 0 24 24" stroke="white" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round"
                  d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            </div>
            <span className="font-serif text-base font-semibold" style={{ color: 'var(--ink-primary)' }}>
              Word Tracker
            </span>
          </div>

          {/* User + logout */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-parchment-100 shadow-warm-sm"
                style={{ background: 'linear-gradient(135deg, #6a4b22, #3d2b22)' }}>
                {emailInitial}
              </div>
              <span className="hidden text-sm sm:block" style={{ color: 'var(--ink-secondary)' }}>
                {user.email}
              </span>
            </div>
            <LogoutButton />
          </div>
        </div>
      </header>

      {/* ── Main ── */}
      <main className="mx-auto max-w-4xl px-6 py-10 space-y-5">

        {/* Welcome */}
        <div className="animate-slide-up">
          <h1 className="font-serif text-3xl font-bold" style={{ color: 'var(--ink-primary)' }}>
            Hello,{' '}
            <span style={{ color: 'var(--accent-gold)' }}>{username}</span>{' '}
            📖
          </h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--ink-muted)' }}>
            Your personal English → Bengali reading companion.
          </p>
        </div>

        {/* Due-words banner */}
        {dueCount > 0 && (
          <div className="animate-slide-up stagger-1 flex items-center justify-between gap-4 rounded-2xl border px-5 py-4"
            style={{ borderColor: '#d4a96a', background: 'linear-gradient(135deg, #fef9ee, #fdf3d8)' }}>
            <div className="flex items-center gap-3">
              <span className="text-2xl">🔖</span>
              <div>
                <p className="text-sm font-semibold" style={{ color: 'var(--ink-primary)' }}>
                  {dueCount} {dueCount === 1 ? 'word' : 'words'} ready for review
                </p>
                <p className="text-xs" style={{ color: 'var(--ink-muted)' }}>Keep up your reading streak!</p>
              </div>
            </div>
            <Link href="/flashcards"
              className="flex-shrink-0 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold text-parchment-50 shadow-warm transition-all duration-200 hover:shadow-warm-md hover:-translate-y-0.5 active:translate-y-0"
              style={{ background: 'linear-gradient(135deg, #8a6b55, #5c4234)' }}>
              Review now
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          </div>
        )}

        {/* Stats */}
        <div className="animate-slide-up stagger-2 grid grid-cols-3 gap-4">
          {[
            { label: 'Words saved', value: totalCount, icon: '📚', glyph: 'library' },
            { label: 'Due for review', value: dueCount, icon: dueCount > 0 ? '🔔' : '✅', glyph: 'review' },
            { label: 'Day streak', value: 1, icon: '🔥', glyph: 'streak' },
          ].map((stat) => (
            <div key={stat.label}
              className="rounded-2xl border p-4 sm:p-5 transition-all duration-300 hover:shadow-warm hover:-translate-y-0.5"
              style={{ borderColor: 'var(--border-warm)', background: 'rgba(255,252,245,0.85)' }}>
              <div className="mb-2 text-xl sm:text-2xl">{stat.icon}</div>
              <div className="font-serif text-2xl sm:text-3xl font-bold" style={{ color: 'var(--ink-primary)' }}>
                {stat.value}
              </div>
              <div className="mt-0.5 text-xs sm:text-sm" style={{ color: 'var(--ink-muted)' }}>{stat.label}</div>
            </div>
          ))}
        </div>

        {/* ① Add word */}
        <div className="animate-slide-up stagger-3">
          <AddWordForm />
        </div>

        {/* ② My Words card — full-width link */}
        <Link href="/my-words" id="my-words-card"
          className="animate-slide-up stagger-4 group flex items-center justify-between rounded-2xl border px-6 py-5 transition-all duration-300 hover:shadow-warm-md hover:-translate-y-0.5"
          style={{ borderColor: 'var(--border-warm)', background: 'rgba(255,252,245,0.85)' }}>
          <div className="flex items-center gap-4">
            <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl shadow-warm-sm transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3"
              style={{ background: 'linear-gradient(135deg, #6a4b22, #3d2b22)' }}>
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="white" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round"
                  d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
            </div>
            <div>
              <p className="font-serif text-base font-semibold" style={{ color: 'var(--ink-primary)' }}>
                My Words
                {totalCount > 0 && (
                  <span className="ml-2 rounded-full px-2 py-0.5 text-xs font-semibold"
                    style={{ background: 'var(--parchment-dark, #f5ead6)', color: 'var(--accent-gold)' }}>
                    {totalCount}
                  </span>
                )}
              </p>
              <p className="text-xs" style={{ color: 'var(--ink-muted)' }}>
                Browse all words with translations, synonyms &amp; antonyms
              </p>
            </div>
          </div>
          <svg className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1"
            style={{ color: 'var(--border-warm)' }}
            fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </Link>

        {/* ③ Flashcards + Practice — one container */}
        <div className="animate-slide-up stagger-5 rounded-2xl border p-2"
          style={{ borderColor: 'var(--border-warm)', background: 'rgba(255,252,245,0.85)' }}>
          <div className="grid grid-cols-2 gap-2">
            {/* Flashcards */}
            <Link href="/flashcards" id="flashcards-section-link"
              className="group flex flex-col items-center justify-center gap-3 rounded-xl border border-transparent py-8 text-center transition-all duration-300 hover:border-parchment-300 hover:shadow-warm-sm hover:-translate-y-0.5"
              style={{ background: 'linear-gradient(135deg, #fef9ee, #fdf3d8)' }}>
              <div className="flex h-13 w-13 items-center justify-center rounded-xl shadow-warm transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3"
                style={{ background: 'linear-gradient(135deg, #8a6b55, #5c4234)' }}>
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="white" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round"
                    d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
              </div>
              <div>
                <p className="font-serif text-sm font-semibold" style={{ color: 'var(--ink-primary)' }}>Flashcards</p>
                <p className="mt-0.5 text-xs" style={{ color: 'var(--ink-muted)' }}>Spaced repetition review</p>
              </div>
              {dueCount > 0 && (
                <span className="rounded-full px-2.5 py-0.5 text-xs font-semibold text-parchment-50"
                  style={{ background: 'var(--accent-gold)' }}>
                  {dueCount} due
                </span>
              )}
            </Link>

            {/* Practice */}
            <Link href="/practice" id="practice-section-link"
              className="group flex flex-col items-center justify-center gap-3 rounded-xl border border-transparent py-8 text-center transition-all duration-300 hover:border-parchment-300 hover:shadow-warm-sm hover:-translate-y-0.5"
              style={{ background: 'linear-gradient(135deg, #fdf3f0, #faeae6)' }}>
              <div className="flex h-13 w-13 items-center justify-center rounded-xl shadow-warm transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3"
                style={{ background: 'linear-gradient(135deg, #8b2b2b, #5c1c1c)' }}>
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="white" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round"
                    d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              </div>
              <div>
                <p className="font-serif text-sm font-semibold" style={{ color: 'var(--ink-primary)' }}>Practice</p>
                <p className="mt-0.5 text-xs" style={{ color: 'var(--ink-muted)' }}>Chat with Rex, your tutor</p>
              </div>
            </Link>
          </div>
        </div>

        {/* ④ Daily Discovery */}
        <DailyDiscovery />
      </main>
    </div>
  )
}
