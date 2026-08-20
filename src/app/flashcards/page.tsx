import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/utils/supabase/server'
import FlashcardDeck from '@/components/FlashcardDeck'
import type { Word } from '@/types/word'

export default async function FlashcardsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const now = new Date().toISOString()
  const { data, error } = await supabase
    .from('words')
    .select('*')
    .eq('user_id', user.id)
    .lte('next_review_date', now)
    .order('next_review_date', { ascending: true })

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm"
        style={{ background: 'var(--parchment)', color: '#8b2b2b' }}>
        Failed to load words: {error.message}
      </div>
    )
  }

  const dueWords: Word[] = data ?? []

  return (
    <div className="min-h-screen" style={{ background: 'var(--parchment)' }}>
      {/* Ambient blobs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden -z-10">
        <div className="absolute -top-32 -right-32 h-96 w-96 rounded-full opacity-25 blur-3xl"
          style={{ background: 'radial-gradient(circle, #d4a96a 0%, transparent 70%)' }} />
        <div className="absolute -bottom-32 -left-32 h-96 w-96 rounded-full opacity-20 blur-3xl"
          style={{ background: 'radial-gradient(circle, #c4855a 0%, transparent 70%)' }} />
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
              style={{ background: 'linear-gradient(135deg, #6a4b22, #3d2b22)' }}>
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="white" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round"
                  d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
            </div>
            <span className="font-serif text-sm font-semibold" style={{ color: 'var(--ink-primary)' }}>
              Flashcards
            </span>
          </div>

          <div className="w-20" />
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-6 py-12">
        {dueWords.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center py-20 animate-slide-up">
            <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-2xl text-4xl shadow-warm"
              style={{ background: 'linear-gradient(135deg, #fef9ee, #fdf3d8)' }}>
              🎉
            </div>
            <h1 className="font-serif text-2xl font-bold" style={{ color: 'var(--ink-primary)' }}>
              All caught up!
            </h1>
            <p className="mt-2 max-w-xs text-sm" style={{ color: 'var(--ink-muted)' }}>
              No words are due for review right now. Check back later or add new words to your list.
            </p>
            <Link href="/dashboard"
              className="mt-8 inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-parchment-50 shadow-warm transition-all duration-200 hover:shadow-warm-md hover:-translate-y-0.5 active:translate-y-0"
              style={{ background: 'linear-gradient(135deg, #6a4b22, #3d2b22)' }}>
              Back to dashboard
            </Link>
          </div>
        ) : (
          <FlashcardDeck words={dueWords} />
        )}
      </main>
    </div>
  )
}
