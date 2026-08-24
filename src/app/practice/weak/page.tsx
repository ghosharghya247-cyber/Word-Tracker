import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/utils/supabase/server'
import ChatInterface from '@/components/ChatInterface'
import type { Word } from '@/types/word'
import { isWeakWord, weakScore } from '@/types/word'

export default async function WeakPracticePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data } = await supabase
    .from('words')
    .select('*')
    .eq('user_id', user.id)

  const allWords: Word[] = (data ?? []).map((w) => ({
    ...w,
    review_count: w.review_count ?? 0,
    correct_count: w.correct_count ?? 0,
    last_reviewed_at: w.last_reviewed_at ?? null,
  }))

  // Filter to weak words sorted by weakness score, then cap at 5 for Rex context
  const weakWords = allWords
    .filter(isWeakWord)
    .sort((a, b) => weakScore(b) - weakScore(a))
    .slice(0, 5)

  // The focusWords array passed to ChatInterface (only what Rex needs)
  const focusWords = weakWords.map((w) => ({
    english_word: w.english_word,
    bengali_translation: w.bengali_translation,
  }))

  const totalCount = allWords.length

  return (
    <div className="flex h-screen flex-col" style={{ background: 'var(--parchment)' }}>
      {/* Ambient blobs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden -z-10">
        <div className="absolute -top-32 -right-32 h-96 w-96 rounded-full opacity-20 blur-3xl"
          style={{ background: 'radial-gradient(circle, #e07070 0%, transparent 70%)' }} />
        <div className="absolute -bottom-32 -left-32 h-96 w-96 rounded-full opacity-15 blur-3xl"
          style={{ background: 'radial-gradient(circle, #d4a96a 0%, transparent 70%)' }} />
      </div>

      {/* Navbar */}
      <header className="flex-shrink-0 border-b backdrop-blur-xl z-40"
        style={{ borderColor: 'var(--border-warm)', background: 'rgba(253,248,240,0.85)' }}>
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-3.5">
          <Link href="/dashboard"
            className="flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium shadow-warm-sm transition-all duration-200 hover:shadow-warm"
            style={{ borderColor: 'var(--border-warm)', background: 'var(--parchment)', color: 'var(--ink-secondary)' }}>
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Dashboard
          </Link>

          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg shadow-warm-sm"
              style={{ background: 'linear-gradient(135deg, #8b2b2b, #5c1c1c)' }}>
              <span className="text-sm">⚠️</span>
            </div>
            <div className="flex flex-col">
              <span className="font-serif text-sm font-semibold" style={{ color: 'var(--ink-primary)' }}>
                Rex · Weak Words
              </span>
              {weakWords.length > 0 && (
                <span className="text-[10px]" style={{ color: 'var(--ink-muted)' }}>
                  Drilling {weakWords.length} word{weakWords.length !== 1 ? 's' : ''}
                </span>
              )}
            </div>
          </div>

          <div className="w-24" />
        </div>
      </header>

      {/* Chat fills remaining height */}
      <ChatInterface wordCount={totalCount} focusWords={focusWords.length > 0 ? focusWords : undefined} />
    </div>
  )
}
