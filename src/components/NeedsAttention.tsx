/**
 * NeedsAttention
 * Server component — receives pre-computed weak words from the Dashboard.
 * Shows up to 5 weak words with failure indicator, mastery badge, and CTAs.
 */
import Link from 'next/link'
import MasteryBadge from '@/components/MasteryBadge'
import type { Word } from '@/types/word'
import { deriveMastery } from '@/types/word'

interface WeakWordRow {
  id: string
  english_word: string
  bengali_translation: string
  review_count: number
  correct_count: number
  review_interval: number
}

interface Props {
  weakWords: WeakWordRow[]
}

function failureRate(w: WeakWordRow): number {
  if (w.review_count === 0) return 0
  return (w.review_count - w.correct_count) / w.review_count
}

export default function NeedsAttention({ weakWords }: Props) {
  if (!weakWords || weakWords.length === 0) return null
  const hasWeakWords = true

  return (
    <section
      className="animate-slide-up rounded-2xl border overflow-hidden"
      style={{ borderColor: '#e8c0b0', background: 'rgba(255,252,250,0.9)' }}
    >
      {/* Section header */}
      <div
        className="flex items-center justify-between px-5 py-4 border-b"
        style={{ borderColor: '#f0d0c0', background: 'linear-gradient(135deg, #fff5f2, #fef0ec)' }}
      >
        <div className="flex items-center gap-2.5">
          <span className="text-lg">⚠️</span>
          <div>
            <h2 className="font-serif text-sm font-bold" style={{ color: '#6b2020' }}>
              Needs Attention
            </h2>
            <p className="text-[10px]" style={{ color: '#a05050' }}>
              {hasWeakWords
                ? `${weakWords.length} word${weakWords.length !== 1 ? 's' : ''} with high failure rate`
                : 'No weak words detected'}
            </p>
          </div>
        </div>

        {hasWeakWords && (
          <div className="flex items-center gap-2">
            {/* Practice with Rex CTA */}
            <Link
              href="/practice/weak"
              id="needs-attention-rex-link"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-all duration-200 hover:shadow-warm hover:-translate-y-0.5"
              style={{ borderColor: '#d0a0a0', background: 'white', color: '#8b2b2b' }}
            >
              <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
              Ask Rex
            </Link>

            {/* Flashcard CTA */}
            <Link
              href="/flashcards/weak"
              id="needs-attention-flashcard-link"
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold text-white transition-all duration-200 hover:shadow-warm hover:-translate-y-0.5"
              style={{ background: 'linear-gradient(135deg, #8b2b2b, #5c1c1c)' }}
            >
              <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
              Practice weak words
            </Link>
          </div>
        )}
      </div>

      {/* Content */}
      {hasWeakWords ? (
        <div className="divide-y" style={{ borderColor: '#f5e0d8' }}>
          {weakWords.map((word, i) => {
            const rate = failureRate(word)
            const failPct = Math.round(rate * 100)
            const mastery = deriveMastery(word)
            return (
              <div
                key={word.id}
                className="flex items-center gap-4 px-5 py-3.5 transition-colors duration-150 hover:bg-rose-50/40"
                style={{ animationDelay: `${i * 40}ms` }}
              >
                {/* Failure bar */}
                <div className="flex-shrink-0 w-12 text-right">
                  <span className="text-sm font-bold tabular-nums" style={{ color: '#8b2b2b' }}>
                    {failPct}%
                  </span>
                  <p className="text-[9px] leading-tight" style={{ color: '#c08080' }}>failed</p>
                </div>

                {/* Thin failure bar */}
                <div className="flex-shrink-0 w-16 hidden sm:block">
                  <div className="h-1.5 w-full rounded-full overflow-hidden" style={{ background: '#f5e0d8' }}>
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${failPct}%`,
                        background: failPct >= 70 ? '#c0392b' : failPct >= 50 ? '#e07050' : '#e0a080',
                      }}
                    />
                  </div>
                </div>

                {/* Word + translation */}
                <div className="flex-1 min-w-0">
                  <span className="font-serif font-bold text-sm" style={{ color: 'var(--ink-primary)' }}>
                    {word.english_word}
                  </span>
                  <span className="mx-1.5 text-xs" style={{ color: 'var(--border-warm)' }}>→</span>
                  <span className="text-sm" style={{ color: 'var(--accent-gold)' }}>
                    {word.bengali_translation}
                  </span>
                </div>

                {/* Review count */}
                <div className="hidden sm:block flex-shrink-0 text-xs text-right" style={{ color: 'var(--ink-muted)' }}>
                  <span className="font-semibold tabular-nums">{word.correct_count}/{word.review_count}</span>
                  <span className="ml-0.5">correct</span>
                </div>

                {/* Mastery badge */}
                <div className="flex-shrink-0">
                  <MasteryBadge level={mastery} size="sm" />
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        /* Empty / positive state */
        <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
          <span className="text-3xl">🌟</span>
          <p className="font-serif text-sm font-semibold" style={{ color: 'var(--ink-primary)' }}>
            All words looking strong!
          </p>
          <p className="text-xs max-w-xs" style={{ color: 'var(--ink-muted)' }}>
            No word has been reviewed ≥ 3 times with a failure rate above 40%. Keep it up!
          </p>
        </div>
      )}

      {/* Mobile CTAs (below list) */}
      {hasWeakWords && (
        <div className="flex gap-2 px-5 py-4 border-t sm:hidden" style={{ borderColor: '#f0d0c0' }}>
          <Link
            href="/practice/weak"
            className="flex-1 text-center rounded-lg border py-2 text-xs font-medium transition-all hover:shadow-warm"
            style={{ borderColor: '#d0a0a0', background: 'white', color: '#8b2b2b' }}
          >
            Ask Rex
          </Link>
          <Link
            href="/flashcards/weak"
            className="flex-1 text-center rounded-lg py-2 text-xs font-semibold text-white transition-all hover:shadow-warm"
            style={{ background: 'linear-gradient(135deg, #8b2b2b, #5c1c1c)' }}
          >
            Practice weak words
          </Link>
        </div>
      )}
    </section>
  )
}
