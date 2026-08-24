import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/utils/supabase/server'
import LogoutButton from '@/components/LogoutButton'
import DeleteWordButton from '@/components/DeleteWordButton'
import MasteryBadge from '@/components/MasteryBadge'
import type { Word } from '@/types/word'
import { deriveMastery, reviewAccuracy } from '@/types/word'

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

function isDue(iso: string) { return new Date(iso) <= new Date() }

function PillList({ items, variant }: { items: string[]; variant: 'synonym' | 'antonym' }) {
  if (!items || items.length === 0)
    return <span className="text-xs italic" style={{ color: 'var(--ink-muted)' }}>—</span>
  const style = variant === 'synonym'
    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
    : 'bg-rose-50 text-rose-600 border border-rose-200'
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((item) => (
        <span key={item} className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${style}`}>{item}</span>
      ))}
    </div>
  )
}

export default async function MyWordsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: words } = await supabase
    .from('words')
    .select('*')
    .eq('user_id', user.id)
    .order('english_word', { ascending: true })

  const safeWords: Word[] = (words ?? []).map((w) => ({
    ...w,
    review_count: w.review_count ?? 0,
    correct_count: w.correct_count ?? 0,
    last_reviewed_at: w.last_reviewed_at ?? null,
  }))
  const emailInitial = user.email?.[0]?.toUpperCase() ?? '?'

  return (
    <div className="min-h-screen" style={{ background: 'var(--parchment)' }}>
      {/* Ambient blobs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden -z-10">
        <div className="absolute -top-32 -right-32 h-96 w-96 rounded-full opacity-25 blur-3xl"
          style={{ background: 'radial-gradient(circle, #d4a96a 0%, transparent 70%)' }} />
        <div className="absolute bottom-10 left-10 h-64 w-64 rounded-full opacity-20 blur-3xl"
          style={{ background: 'radial-gradient(circle, #c4855a 0%, transparent 70%)' }} />
      </div>

      {/* Navbar */}
      <header className="sticky top-0 z-40 border-b backdrop-blur-xl"
        style={{ borderColor: 'var(--border-warm)', background: 'rgba(253,248,240,0.85)' }}>
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <Link href="/dashboard"
              className="flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium shadow-warm-sm transition-all duration-200 hover:shadow-warm"
              style={{ borderColor: 'var(--border-warm)', background: 'var(--parchment)', color: 'var(--ink-secondary)' }}>
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
              Dashboard
            </Link>
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg shadow-warm-sm"
                style={{ background: 'linear-gradient(135deg, #6a4b22, #3d2b22)' }}>
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="white" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round"
                    d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
              </div>
              <span className="font-serif text-sm font-semibold" style={{ color: 'var(--ink-primary)' }}>My Words</span>
              {safeWords.length > 0 && (
                <span className="rounded-full px-2 py-0.5 text-xs font-semibold"
                  style={{ background: '#f5ead6', color: 'var(--accent-gold)' }}>
                  {safeWords.length}
                </span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-parchment-100 shadow-warm-sm"
              style={{ background: 'linear-gradient(135deg, #6a4b22, #3d2b22)' }}>
              {emailInitial}
            </div>
            <LogoutButton />
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="mx-auto max-w-4xl px-6 py-10">
        <div className="mb-8 animate-slide-up">
          <h1 className="font-serif text-2xl font-bold" style={{ color: 'var(--ink-primary)' }}>My Words</h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--ink-muted)' }}>
            {safeWords.length === 0
              ? 'No words yet — add some from the dashboard!'
              : `${safeWords.length} ${safeWords.length === 1 ? 'word' : 'words'} · sorted A → Z`}
          </p>
        </div>

        {safeWords.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border py-20 text-center animate-slide-up"
            style={{ borderColor: 'var(--border-warm)', background: 'rgba(255,252,245,0.85)' }}>
            <div className="mb-4 text-5xl">📖</div>
            <p className="font-serif text-base font-medium" style={{ color: 'var(--ink-primary)' }}>
              Your vocabulary shelf is empty
            </p>
            <p className="mt-1 text-sm" style={{ color: 'var(--ink-muted)' }}>
              Head back to the dashboard to add your first word.
            </p>
            <Link href="/dashboard"
              className="mt-5 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-parchment-50 shadow-warm transition-all duration-200 hover:shadow-warm-md hover:-translate-y-0.5"
              style={{ background: 'linear-gradient(135deg, #6a4b22, #3d2b22)' }}>
              Go to dashboard
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {safeWords.map((word, i) => {
              const due = isDue(word.next_review_date)
              return (
                <div key={word.id} id={word.id}
                  className="animate-slide-up rounded-2xl border px-5 py-4 transition-all duration-300 hover:shadow-warm hover:-translate-y-0.5"
                  style={{
                    borderColor: 'var(--border-warm)',
                    background: 'rgba(255,252,245,0.85)',
                    animationDelay: `${Math.min(i * 40, 300)}ms`,
                  }}>

                  {/* Top: index + English · Bengali + mastery badge + delete */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-baseline gap-2.5 flex-wrap flex-1 min-w-0">
                      <span className="flex-shrink-0 w-6 text-right text-xs font-semibold tabular-nums"
                        style={{ color: 'var(--border-warm)' }}>{i + 1}</span>
                      <span className="font-serif text-base font-bold" style={{ color: 'var(--ink-primary)' }}>
                        {word.english_word}
                      </span>
                      <span style={{ color: 'var(--border-warm)' }}>·</span>
                      <span className="font-serif text-base font-medium" style={{ color: 'var(--accent-gold)' }}>
                        {word.bengali_translation}
                      </span>
                      <MasteryBadge level={deriveMastery(word)} />
                    </div>
                    <DeleteWordButton id={word.id} />
                  </div>

                  {/* Synonyms + antonyms */}
                  <div className="mt-3 ml-8 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:gap-2">
                      <span className="flex-shrink-0 text-xs font-bold uppercase tracking-wide text-emerald-600 sm:w-20 sm:mt-0.5">
                        Synonyms
                      </span>
                      <PillList items={word.synonyms ?? []} variant="synonym" />
                    </div>
                    <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:gap-2">
                      <span className="flex-shrink-0 text-xs font-bold uppercase tracking-wide text-rose-500 sm:w-20 sm:mt-0.5">
                        Antonyms
                      </span>
                      <PillList items={word.antonyms ?? []} variant="antonym" />
                    </div>
                  </div>

                  {/* Metadata */}
                  <div className="mt-3 ml-8 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--ink-muted)' }}>
                      <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round"
                          d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                      Added {formatDate(word.created_at)}
                    </span>
                    <span style={{ color: 'var(--border-warm)' }}>|</span>
                    <span className={`flex items-center gap-1.5 text-xs font-medium ${due ? 'text-amber-700' : ''}`}
                      style={due ? {} : { color: 'var(--ink-muted)' }}>
                      <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      {due ? '🔖 Due now' : `Review ${formatDate(word.next_review_date)}`}
                    </span>
                    <span style={{ color: 'var(--border-warm)' }}>|</span>
                    <span className="rounded-full px-2 py-0.5 text-xs font-medium"
                      style={{ background: '#f5ead6', color: 'var(--ink-secondary)' }}>
                      {word.review_interval}d interval
                    </span>
                    {(() => {
                      const acc = reviewAccuracy(word)
                      return acc !== null ? (
                        <>
                          <span style={{ color: 'var(--border-warm)' }}>|</span>
                          <span className="text-xs font-medium" style={{ color: 'var(--ink-muted)' }}>
                            {word.review_count} review{word.review_count !== 1 ? 's' : ''} · {acc}% accuracy
                          </span>
                        </>
                      ) : null
                    })()}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}
