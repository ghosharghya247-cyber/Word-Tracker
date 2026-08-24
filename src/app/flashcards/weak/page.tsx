import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/utils/supabase/server'
import FlashcardDeck from '@/components/FlashcardDeck'
import type { Word } from '@/types/word'
import { isWeakWord, weakScore } from '@/types/word'

export default async function WeakFlashcardsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data, error } = await supabase
    .from('words')
    .select('*')
    .eq('user_id', user.id)

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm"
        style={{ background: 'var(--parchment)', color: '#8b2b2b' }}>
        Failed to load words: {error.message}
      </div>
    )
  }

  const allWords: Word[] = (data ?? []).map((w) => ({
    ...w,
    review_count: w.review_count ?? 0,
    correct_count: w.correct_count ?? 0,
    last_reviewed_at: w.last_reviewed_at ?? null,
  }))

  // Apply the weak-word rule and sort weakest first
  const weakWords = allWords
    .filter(isWeakWord)
    .sort((a, b) => weakScore(b) - weakScore(a))

  return (
    <div className="min-h-screen" style={{ background: 'var(--parchment)' }}>
      {/* Ambient blobs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden -z-10">
        <div className="absolute -top-32 -right-32 h-96 w-96 rounded-full opacity-25 blur-3xl"
          style={{ background: 'radial-gradient(circle, #e07070 0%, transparent 70%)' }} />
        <div className="absolute -bottom-32 -left-32 h-96 w-96 rounded-full opacity-15 blur-3xl"
          style={{ background: 'radial-gradient(circle, #d4a96a 0%, transparent 70%)' }} />
      </div>

      {/* Navbar */}
      <header className="sticky top-0 z-40 border-b backdrop-blur-xl"
        style={{ borderColor: 'var(--border-warm)', background: 'rgba(253,248,240,0.85)' }}>
        <div className="mx-auto flex max-w-2xl items-center justify-between px-6 py-4">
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
              style={{ background: 'linear-gradient(135deg, #8b2b2b, #5c1c1c)' }}>
              <span className="text-sm">⚠️</span>
            </div>
            <span className="font-serif text-sm font-semibold" style={{ color: 'var(--ink-primary)' }}>
              Needs Attention
            </span>
          </div>

          <div className="w-20" />
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-6 py-12">
        {weakWords.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center py-20 animate-slide-up">
            <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-2xl text-4xl shadow-warm"
              style={{ background: 'linear-gradient(135deg, #fef9ee, #fdf3d8)' }}>
              🎉
            </div>
            <h1 className="font-serif text-2xl font-bold" style={{ color: 'var(--ink-primary)' }}>
              No weak words!
            </h1>
            <p className="mt-2 max-w-xs text-sm" style={{ color: 'var(--ink-muted)' }}>
              None of your words meet the weak-word criteria yet. Keep reviewing and they'll appear here if they need extra work.
            </p>
            <Link href="/dashboard"
              className="mt-8 inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-parchment-50 shadow-warm transition-all duration-200 hover:shadow-warm-md hover:-translate-y-0.5 active:translate-y-0"
              style={{ background: 'linear-gradient(135deg, #6a4b22, #3d2b22)' }}>
              Back to dashboard
            </Link>
          </div>
        ) : (
          <>
            <div className="mb-8 text-center animate-slide-up">
              <p className="text-xs font-semibold uppercase tracking-widest mb-1" style={{ color: '#8b2b2b' }}>
                Needs Attention
              </p>
              <h1 className="font-serif text-2xl font-bold" style={{ color: 'var(--ink-primary)' }}>
                {weakWords.length} weak {weakWords.length === 1 ? 'word' : 'words'} to work on
              </h1>
              <p className="mt-1 text-xs" style={{ color: 'var(--ink-muted)' }}>
                Sorted by failure rate — highest first
              </p>
            </div>
            <FlashcardDeck words={weakWords} />
          </>
        )}
      </main>
    </div>
  )
}
