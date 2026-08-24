'use client'

import { useState, useCallback, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import type { Word } from '@/types/word'
import { deriveMastery } from '@/types/word'
import MasteryBadge from '@/components/MasteryBadge'

// ── Rating type (mirrors API) ──────────────────────────────────────────────
type Rating = 'again' | 'hard' | 'good' | 'easy'

// ── Interval preview (client-side mirror of the API algorithm) ────────────
// Keep in sync with src/app/api/words/[id]/route.ts → nextInterval()
function previewInterval(current: number, rating: Rating): number {
  switch (rating) {
    case 'again': return 1
    case 'hard':  return Math.max(1, Math.floor(current * 1.2))
    case 'good':  return current * 2
    case 'easy':  return current * 3
  }
}

function isCorrect(rating: Rating): boolean {
  return rating === 'good' || rating === 'easy'
}

// ── Rating button config ───────────────────────────────────────────────────
const RATINGS: {
  value: Rating
  label: string
  key: '1' | '2' | '3' | '4'
  style: React.CSSProperties
  className: string
}[] = [
  {
    value: 'again',
    label: 'Again',
    key: '1',
    style: { borderColor: '#f0b8b8', background: '#fff5f5', color: '#8b2b2b' },
    className:
      'flex flex-col items-center gap-0.5 rounded-2xl border-2 px-4 py-3 text-sm font-semibold transition-all duration-150 hover:-translate-y-0.5 hover:shadow-warm active:translate-y-0 disabled:opacity-40 disabled:cursor-not-allowed select-none',
  },
  {
    value: 'hard',
    label: 'Hard',
    key: '2',
    style: { borderColor: '#f5d0a0', background: '#fffbf0', color: '#8a5010' },
    className:
      'flex flex-col items-center gap-0.5 rounded-2xl border-2 px-4 py-3 text-sm font-semibold transition-all duration-150 hover:-translate-y-0.5 hover:shadow-warm active:translate-y-0 disabled:opacity-40 disabled:cursor-not-allowed select-none',
  },
  {
    value: 'good',
    label: 'Good',
    key: '3',
    style: { borderColor: '#a0c8f0', background: '#f0f8ff', color: '#1a5c8a' },
    className:
      'flex flex-col items-center gap-0.5 rounded-2xl border-2 px-4 py-3 text-sm font-semibold transition-all duration-150 hover:-translate-y-0.5 hover:shadow-warm active:translate-y-0 disabled:opacity-40 disabled:cursor-not-allowed select-none',
  },
  {
    value: 'easy',
    label: 'Easy',
    key: '4',
    style: { borderColor: '#a0e0b8', background: '#f0fff8', color: '#1a6a3c' },
    className:
      'flex flex-col items-center gap-0.5 rounded-2xl border-2 px-4 py-3 text-sm font-semibold transition-all duration-150 hover:-translate-y-0.5 hover:shadow-warm active:translate-y-0 disabled:opacity-40 disabled:cursor-not-allowed select-none',
  },
]

// ── Session result ─────────────────────────────────────────────────────────
interface SessionResult {
  word: Word
  rating: Rating
  newInterval: number
}

// ── Score pill colours ─────────────────────────────────────────────────────
const SCORE_CONFIG: Record<Rating, { label: string; bg: string; text: string; border: string }> = {
  again: { label: 'Again', bg: '#fff5f5', text: '#8b2b2b', border: '#f0b8b8' },
  hard:  { label: 'Hard',  bg: '#fffbf0', text: '#8a5010', border: '#f5d0a0' },
  good:  { label: 'Good',  bg: '#f0f8ff', text: '#1a5c8a', border: '#a0c8f0' },
  easy:  { label: 'Easy',  bg: '#f0fff8', text: '#1a6a3c', border: '#a0e0b8' },
}

// ── Recap row colour ───────────────────────────────────────────────────────
function recapRowClass(rating: Rating): string {
  switch (rating) {
    case 'again': return 'border-rose-100 bg-rose-50/40'
    case 'hard':  return 'border-amber-100 bg-amber-50/30'
    case 'good':  return 'border-sky-100 bg-sky-50/30'
    case 'easy':  return 'border-emerald-100 bg-emerald-50/50'
  }
}

// ═══════════════════════════════════════════════════════════════════════════
export default function FlashcardDeck({ words }: { words: Word[] }) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isFlipped, setIsFlipped] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [results, setResults] = useState<SessionResult[]>([])
  const [isComplete, setIsComplete] = useState(false)
  const router = useRouter()

  const total = words.length
  const current = words[currentIndex]
  const progress = (currentIndex / total) * 100

  // ── Flip ────────────────────────────────────────────────────────────────
  const handleFlip = useCallback(() => {
    if (!isProcessing && !isComplete) setIsFlipped((f) => !f)
  }, [isProcessing, isComplete])

  // ── Rate ────────────────────────────────────────────────────────────────
  const handleRate = useCallback(
    async (rating: Rating) => {
      if (isProcessing || !isFlipped) return
      setIsProcessing(true)

      const newInterval = previewInterval(current.review_interval, rating)

      try {
        await fetch(`/api/words/${current.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ rating }),
        })
      } catch { /* continue even on network fail — UX must not stall */ }

      setResults((prev) => [...prev, { word: current, rating, newInterval }])
      const nextIndex = currentIndex + 1

      if (nextIndex >= total) {
        setIsComplete(true)
        setIsProcessing(false)
      } else {
        setTimeout(() => {
          setCurrentIndex(nextIndex)
          setIsFlipped(false)
          setIsProcessing(false)
        }, 200)
      }
    },
    [current, currentIndex, isFlipped, isProcessing, total]
  )

  // ── Keyboard shortcuts ──────────────────────────────────────────────────
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      // Never fire when user is typing in an input/textarea/select
      const tag = (e.target as HTMLElement)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if (e.metaKey || e.ctrlKey || e.altKey) return

      if (isComplete) return

      switch (e.key) {
        case ' ':
          e.preventDefault()
          handleFlip()
          break
        case '1':
          if (isFlipped && !isProcessing) handleRate('again')
          break
        case '2':
          if (isFlipped && !isProcessing) handleRate('hard')
          break
        case '3':
          if (isFlipped && !isProcessing) handleRate('good')
          break
        case '4':
          if (isFlipped && !isProcessing) handleRate('easy')
          break
      }
    }

    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [handleFlip, handleRate, isFlipped, isProcessing, isComplete])

  // ════════════════════════════════════════════════════════════════════════
  // SESSION COMPLETE
  // ════════════════════════════════════════════════════════════════════════
  if (isComplete) {
    const counts = { again: 0, hard: 0, good: 0, easy: 0 } as Record<Rating, number>
    results.forEach((r) => counts[r.rating]++)
    const successCount = results.filter((r) => isCorrect(r.rating)).length
    const successRate = Math.round((successCount / total) * 100)

    return (
      <div className="flex flex-col items-center text-center animate-slide-up">
        <div
          className="mb-6 flex h-20 w-20 items-center justify-center rounded-2xl text-4xl shadow-warm"
          style={{ background: 'linear-gradient(135deg, #fef9ee, #fdf3d8)' }}
        >
          ✨
        </div>
        <h1 className="font-serif text-2xl font-bold" style={{ color: 'var(--ink-primary)' }}>
          Session complete!
        </h1>
        <p className="mt-2 text-sm" style={{ color: 'var(--ink-muted)' }}>
          You reviewed {total} {total === 1 ? 'word' : 'words'} · {successRate}% success rate
        </p>

        {/* Score grid */}
        <div className="mt-6 grid grid-cols-4 gap-2 w-full max-w-xs">
          {(Object.entries(counts) as [Rating, number][]).map(([rating, n]) => {
            const c = SCORE_CONFIG[rating]
            return (
              <div
                key={rating}
                className="flex flex-col items-center rounded-2xl border py-3 px-2"
                style={{ background: c.bg, borderColor: c.border }}
              >
                <span className="text-2xl font-bold" style={{ color: c.text }}>{n}</span>
                <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide" style={{ color: c.text }}>
                  {c.label}
                </span>
              </div>
            )
          })}
        </div>

        {/* Recap list */}
        <div className="mt-8 w-full max-w-sm space-y-2 text-left">
          {results.map(({ word, rating, newInterval }) => {
            // Simulate updated stats for mastery display
            const simWord = {
              ...word,
              review_count: (word.review_count ?? 0) + 1,
              correct_count: isCorrect(rating)
                ? (word.correct_count ?? 0) + 1
                : (word.correct_count ?? 0),
              review_interval: newInterval,
            }
            const c = SCORE_CONFIG[rating]
            return (
              <div
                key={word.id}
                className={`flex items-center gap-3 rounded-xl border px-4 py-2.5 text-sm ${recapRowClass(rating)}`}
              >
                {/* Rating pill */}
                <span
                  className="flex-shrink-0 rounded-lg border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide"
                  style={{ background: c.bg, borderColor: c.border, color: c.text }}
                >
                  {c.label}
                </span>

                {/* Word info */}
                <div className="flex-1 min-w-0">
                  <span className="font-serif font-semibold" style={{ color: 'var(--ink-primary)' }}>
                    {word.english_word}
                  </span>
                  <span className="mx-1.5" style={{ color: 'var(--border-warm)' }}>→</span>
                  <span style={{ color: 'var(--accent-gold)' }}>{word.bengali_translation}</span>
                </div>

                {/* Mastery badge */}
                <span className="flex-shrink-0">
                  <MasteryBadge level={deriveMastery(simWord)} size="sm" />
                </span>
              </div>
            )
          })}
        </div>

        <button
          onClick={() => router.push('/dashboard')}
          className="mt-10 inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-parchment-50 shadow-warm transition-all duration-200 hover:shadow-warm-md hover:-translate-y-0.5 active:translate-y-0"
          style={{ background: 'linear-gradient(135deg, #6a4b22, #3d2b22)' }}
        >
          Back to dashboard
        </button>
      </div>
    )
  }

  // ════════════════════════════════════════════════════════════════════════
  // ACTIVE CARD
  // ════════════════════════════════════════════════════════════════════════
  return (
    <div className="flex flex-col items-center animate-slide-up">
      {/* Progress bar */}
      <div className="mb-8 w-full">
        <div className="mb-2 flex items-center justify-between text-xs" style={{ color: 'var(--ink-muted)' }}>
          <span>Card {currentIndex + 1} of {total}</span>
          <span>{Math.round(progress)}% done</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ background: 'var(--border-subtle, #f0e6d4)' }}>
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{ width: `${progress}%`, background: 'linear-gradient(90deg, #8a6b55, #5c4234)' }}
          />
        </div>
      </div>

      {/* ── 3-D Flip card ─────────────────────────────────────────────── */}
      <div
        className="w-full cursor-pointer select-none"
        style={{ perspective: '1200px' }}
        onClick={handleFlip}
        role="button"
        aria-label={isFlipped ? 'Showing Bengali. Click to flip back.' : 'Click to reveal Bengali translation.'}
      >
        <div
          style={{
            transformStyle: 'preserve-3d',
            transition: 'transform 0.5s cubic-bezier(0.4, 0, 0.2, 1)',
            transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
            position: 'relative',
            minHeight: '300px',
          }}
        >
          {/* ── FRONT — English ───────────────────────────────────────── */}
          <div
            className="absolute inset-0 flex flex-col items-center justify-center rounded-3xl p-10 shadow-warm-md"
            style={{
              backfaceVisibility: 'hidden',
              borderWidth: 1,
              borderStyle: 'solid',
              borderColor: 'var(--border-warm)',
              background: 'rgba(255,252,245,0.92)',
            } as React.CSSProperties}
          >
            {/* Card counter */}
            <p className="mb-3 text-[10px] font-semibold uppercase tracking-widest" style={{ color: 'var(--border-warm)' }}>
              {currentIndex + 1} / {total}
            </p>
            <p className="mb-4 text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--accent-gold)' }}>
              English
            </p>
            <h2 className="font-serif text-center text-4xl font-bold" style={{ color: 'var(--ink-primary)' }}>
              {current.english_word}
            </h2>

            {/* Reveal hint */}
            <div className="mt-10 flex flex-col items-center gap-1.5">
              <p className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--ink-muted)' }}>
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5" />
                </svg>
                Click to reveal translation
              </p>
              {/* Desktop keyboard hint */}
              <p className="hidden sm:flex items-center gap-1 text-[10px]" style={{ color: 'var(--border-warm)' }}>
                <kbd className="rounded border px-1 py-0.5 font-mono text-[10px]" style={{ borderColor: 'var(--border-warm)', background: 'var(--parchment-dark)' }}>
                  Space
                </kbd>
                to flip
              </p>
            </div>
          </div>

          {/* ── BACK — Bengali + rating buttons ───────────────────────── */}
          <div
            className="absolute inset-0 flex flex-col items-center justify-center rounded-3xl p-8 shadow-warm-md"
            style={{
              backfaceVisibility: 'hidden',
              transform: 'rotateY(180deg)',
              borderWidth: 1,
              borderStyle: 'solid',
              borderColor: '#ddb96a',
              background: 'linear-gradient(135deg, rgba(254,249,238,0.97), rgba(253,243,216,0.97))',
            } as React.CSSProperties}
          >
            {/* English label */}
            <p className="mb-1 text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--ink-muted)' }}>
              {current.english_word}
            </p>

            {/* Bengali translation */}
            <h2 className="font-serif text-center text-4xl font-bold" style={{ color: 'var(--accent-gold)' }}>
              {current.bengali_translation}
            </h2>

            {/* Metadata row */}
            <div className="mt-3 flex items-center gap-3 text-xs" style={{ color: 'var(--ink-muted)' }}>
              <span>
                Interval:{' '}
                <span className="font-semibold" style={{ color: 'var(--ink-secondary)' }}>
                  {current.review_interval}d
                </span>
              </span>
              {(current.review_count ?? 0) > 0 && (
                <>
                  <span style={{ color: 'var(--border-warm)' }}>·</span>
                  <span>
                    {Math.round(((current.correct_count ?? 0) / (current.review_count ?? 1)) * 100)}% accuracy
                  </span>
                </>
              )}
              <span style={{ color: 'var(--border-warm)' }}>·</span>
              <MasteryBadge level={deriveMastery({
                review_count: current.review_count ?? 0,
                correct_count: current.correct_count ?? 0,
                review_interval: current.review_interval,
              })} size="sm" />
            </div>

            {/* ── Rating buttons ─────────────────────────────────────── */}
            <div
              className="mt-7 grid grid-cols-4 gap-2 w-full"
              onClick={(e) => e.stopPropagation()}
            >
              {RATINGS.map((r) => {
                const preview = previewInterval(current.review_interval, r.value)
                return (
                  <button
                    key={r.value}
                    onClick={() => handleRate(r.value)}
                    disabled={isProcessing}
                    id={`rate-${r.value}`}
                    className={r.className}
                    style={r.style}
                  >
                    <span className="text-sm font-bold">{r.label}</span>
                    <span className="text-[10px] font-medium opacity-70">{preview}d</span>
                    {/* Desktop key hint */}
                    <span
                      className="hidden sm:inline-block mt-0.5 rounded border px-1 text-[9px] font-mono opacity-50"
                      style={{ borderColor: 'currentColor' }}
                    >
                      {r.key}
                    </span>
                  </button>
                )
              })}
            </div>

            {/* Desktop keyboard hint for rating */}
            <p className="hidden sm:block mt-3 text-[10px]" style={{ color: 'var(--border-warm)' }}>
              Press{' '}
              <kbd className="rounded border px-1 font-mono" style={{ borderColor: 'var(--border-warm)', background: 'var(--parchment-dark)' }}>1</kbd>
              {' – '}
              <kbd className="rounded border px-1 font-mono" style={{ borderColor: 'var(--border-warm)', background: 'var(--parchment-dark)' }}>4</kbd>
              {' '}to rate
            </p>
          </div>
        </div>
      </div>

      {/* Remaining count */}
      {total - currentIndex - 1 > 0 && (
        <p className="mt-6 text-xs" style={{ color: 'var(--ink-muted)' }}>
          {total - currentIndex - 1} more {total - currentIndex - 1 === 1 ? 'card' : 'cards'} remaining
        </p>
      )}
    </div>
  )
}
