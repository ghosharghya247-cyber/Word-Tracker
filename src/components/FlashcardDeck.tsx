'use client'

import { useState, useCallback, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import type { Word } from '@/types/word'
import { deriveMastery } from '@/types/word'
import MasteryBadge from '@/components/MasteryBadge'

type Rating = 'again' | 'hard' | 'good' | 'easy'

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

const RATINGS: {
  value: Rating
  label: string
  emoji: string
  key: '1' | '2' | '3' | '4'
  style: React.CSSProperties
  glowClass: string
  className: string
}[] = [
  {
    value: 'again', label: 'Again', emoji: '↩', key: '1',
    style: { borderColor: '#f0b8b8', background: 'linear-gradient(135deg,#fff5f5,#ffe8e8)', color: '#8b2b2b' },
    glowClass: 'rating-glow-again',
    className: 'flex flex-col items-center gap-0.5 rounded-2xl border-2 px-4 py-3 text-sm font-semibold transition-all duration-200 hover:-translate-y-1 hover:shadow-warm active:translate-y-0 disabled:opacity-40 disabled:cursor-not-allowed select-none',
  },
  {
    value: 'hard', label: 'Hard', emoji: '~', key: '2',
    style: { borderColor: '#f5d0a0', background: 'linear-gradient(135deg,#fffbf0,#fff3d8)', color: '#8a5010' },
    glowClass: 'rating-glow-hard',
    className: 'flex flex-col items-center gap-0.5 rounded-2xl border-2 px-4 py-3 text-sm font-semibold transition-all duration-200 hover:-translate-y-1 hover:shadow-warm active:translate-y-0 disabled:opacity-40 disabled:cursor-not-allowed select-none',
  },
  {
    value: 'good', label: 'Good', emoji: '✓', key: '3',
    style: { borderColor: '#a0c8f0', background: 'linear-gradient(135deg,#f0f8ff,#ddeeff)', color: '#1a5c8a' },
    glowClass: 'rating-glow-good',
    className: 'flex flex-col items-center gap-0.5 rounded-2xl border-2 px-4 py-3 text-sm font-semibold transition-all duration-200 hover:-translate-y-1 hover:shadow-warm active:translate-y-0 disabled:opacity-40 disabled:cursor-not-allowed select-none',
  },
  {
    value: 'easy', label: 'Easy', emoji: '★', key: '4',
    style: { borderColor: '#a0e0b8', background: 'linear-gradient(135deg,#f0fff8,#d8f5e8)', color: '#1a6a3c' },
    glowClass: 'rating-glow-easy',
    className: 'flex flex-col items-center gap-0.5 rounded-2xl border-2 px-4 py-3 text-sm font-semibold transition-all duration-200 hover:-translate-y-1 hover:shadow-warm active:translate-y-0 disabled:opacity-40 disabled:cursor-not-allowed select-none',
  },
]

const SCORE_CONFIG: Record<Rating, { label: string; bg: string; text: string; border: string; emoji: string }> = {
  again: { label: 'Again', bg: 'linear-gradient(135deg,#fff5f5,#ffe8e8)', text: '#8b2b2b', border: '#f0b8b8', emoji: '↩' },
  hard:  { label: 'Hard',  bg: 'linear-gradient(135deg,#fffbf0,#fff3d8)', text: '#8a5010', border: '#f5d0a0', emoji: '~' },
  good:  { label: 'Good',  bg: 'linear-gradient(135deg,#f0f8ff,#ddeeff)', text: '#1a5c8a', border: '#a0c8f0', emoji: '✓' },
  easy:  { label: 'Easy',  bg: 'linear-gradient(135deg,#f0fff8,#d8f5e8)', text: '#1a6a3c', border: '#a0e0b8', emoji: '★' },
}

function recapRowClass(rating: Rating): string {
  switch (rating) {
    case 'again': return 'border-rose-100 bg-rose-50/50'
    case 'hard':  return 'border-amber-100 bg-amber-50/40'
    case 'good':  return 'border-sky-100 bg-sky-50/40'
    case 'easy':  return 'border-emerald-100 bg-emerald-50/60'
  }
}

interface SessionResult { word: Word; rating: Rating; newInterval: number }

// ── Confetti burst ─────────────────────────────────────────────────────────
function ConfettiBurst() {
  const pieces = [
    { color: '#d4a96a', left: '20%', delay: '0ms' },
    { color: '#10b981', left: '35%', delay: '80ms' },
    { color: '#8b2b2b', left: '50%', delay: '40ms' },
    { color: '#38bdf8', left: '65%', delay: '120ms' },
    { color: '#f59e0b', left: '80%', delay: '20ms' },
    { color: '#b07c3a', left: '28%', delay: '160ms' },
    { color: '#6366f1', left: '72%', delay: '60ms' },
    { color: '#10b981', left: '55%', delay: '100ms' },
  ]
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 h-32 overflow-hidden">
      {pieces.map((p, i) => (
        <div key={i} className="confetti-piece"
          style={{ background: p.color, left: p.left, top: '10px', animationDelay: p.delay }} />
      ))}
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════════
export default function FlashcardDeck({ words }: { words: Word[] }) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isFlipped, setIsFlipped] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [results, setResults] = useState<SessionResult[]>([])
  const [isComplete, setIsComplete] = useState(false)
  const [lastRating, setLastRating] = useState<Rating | null>(null)
  const [cardKey, setCardKey] = useState(0)
  const router = useRouter()

  const total = words.length
  const current = words[currentIndex]
  const progress = (currentIndex / total) * 100

  const handleFlip = useCallback(() => {
    if (!isProcessing && !isComplete) setIsFlipped((f) => !f)
  }, [isProcessing, isComplete])

  const handleRate = useCallback(
    async (rating: Rating) => {
      if (isProcessing || !isFlipped) return
      setIsProcessing(true)
      setLastRating(rating)

      const newInterval = previewInterval(current.review_interval, rating)

      try {
        await fetch(`/api/words/${current.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ rating }),
        })
      } catch { /* continue on network fail */ }

      setResults((prev) => [...prev, { word: current, rating, newInterval }])
      const nextIndex = currentIndex + 1

      if (nextIndex >= total) {
        setIsComplete(true)
        setIsProcessing(false)
      } else {
        setTimeout(() => {
          setCurrentIndex(nextIndex)
          setIsFlipped(false)
          setLastRating(null)
          setCardKey((k) => k + 1)
          setIsProcessing(false)
        }, 220)
      }
    },
    [current, currentIndex, isFlipped, isProcessing, total]
  )

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON' || tag === 'A' || (e.target as HTMLElement)?.closest('dialog[open]')) return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (isComplete) return
      switch (e.key) {
        case ' ': e.preventDefault(); handleFlip(); break
        case '1': if (isFlipped && !isProcessing) handleRate('again'); break
        case '2': if (isFlipped && !isProcessing) handleRate('hard'); break
        case '3': if (isFlipped && !isProcessing) handleRate('good'); break
        case '4': if (isFlipped && !isProcessing) handleRate('easy'); break
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [handleFlip, handleRate, isFlipped, isProcessing, isComplete])

  // ── SESSION COMPLETE ─────────────────────────────────────────────────────
  if (isComplete) {
    const counts = { again: 0, hard: 0, good: 0, easy: 0 } as Record<Rating, number>
    results.forEach((r) => counts[r.rating]++)
    const successCount = results.filter((r) => isCorrect(r.rating)).length
    const successRate = Math.round((successCount / total) * 100)

    return (
      <div className="relative flex flex-col items-center text-center animate-scale-in">
        <ConfettiBurst />

        <div className="mb-6 relative">
          <div className="absolute inset-0 rounded-3xl blur-xl opacity-50"
            style={{ background: 'linear-gradient(135deg, #d4a96a, #10b981)' }} />
          <div className="relative flex h-24 w-24 items-center justify-center rounded-3xl text-5xl shadow-warm-lg"
            style={{ background: 'linear-gradient(135deg, #fef9ee, #fdf3d8)' }}>
            ✨
          </div>
        </div>

        <h1 className="font-serif text-3xl font-bold" style={{ color: 'var(--ink-primary)' }}>
          Session complete!
        </h1>
        <p className="mt-2 text-sm" style={{ color: 'var(--ink-muted)' }}>
          {total} {total === 1 ? 'word' : 'words'} reviewed ·{' '}
          <span className="font-semibold" style={{ color: successRate >= 70 ? '#10b981' : 'var(--accent-gold)' }}>
            {successRate}% success
          </span>
        </p>

        {/* Score grid */}
        <div className="mt-6 grid grid-cols-4 gap-2 w-full max-w-xs">
          {(Object.entries(counts) as [Rating, number][]).map(([rating, n]) => {
            const c = SCORE_CONFIG[rating]
            return (
              <div key={rating} className="flex flex-col items-center rounded-2xl border-2 py-3 px-2 transition-all hover:-translate-y-0.5"
                style={{ background: c.bg, borderColor: c.border }}>
                <span className="text-lg mb-0.5">{c.emoji}</span>
                <span className="text-xl font-bold" style={{ color: c.text }}>{n}</span>
                <span className="mt-0.5 text-xs font-semibold uppercase tracking-wide" style={{ color: c.text }}>
                  {c.label}
                </span>
              </div>
            )
          })}
        </div>

        {/* Recap list */}
        <div className="mt-8 w-full max-w-sm space-y-2 text-left">
          {results.map(({ word, rating, newInterval }, i) => {
            const simWord = {
              ...word,
              review_count: (word.review_count ?? 0) + 1,
              correct_count: isCorrect(rating) ? (word.correct_count ?? 0) + 1 : (word.correct_count ?? 0),
              review_interval: newInterval,
            }
            const c = SCORE_CONFIG[rating]
            return (
              <div key={word.id}
                className={`flex items-center gap-3 rounded-xl border px-4 py-2.5 text-sm animate-slide-up ${recapRowClass(rating)}`}
                style={{ animationDelay: `${i * 40}ms` }}>
                <span className="flex-shrink-0 rounded-lg border px-2 py-0.5 text-xs font-bold uppercase tracking-wide"
                  style={{ background: c.bg, borderColor: c.border, color: c.text }}>
                  {c.label}
                </span>
                <div className="flex-1 min-w-0">
                  <span className="font-serif font-semibold" style={{ color: 'var(--ink-primary)' }}>
                    {word.english_word}
                  </span>
                  <span className="mx-1.5" style={{ color: 'var(--border-warm)' }}>→</span>
                  <span style={{ color: 'var(--accent-gold)' }}>{word.bengali_translation}</span>
                </div>
                <span className="flex-shrink-0">
                  <MasteryBadge level={deriveMastery(simWord)} size="sm" />
                </span>
              </div>
            )
          })}
        </div>

        <button onClick={() => router.push('/dashboard')}
          className="mt-10 inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-white shadow-warm-md transition-all duration-300 hover:shadow-warm-lg hover:-translate-y-1 active:translate-y-0"
          style={{ background: 'linear-gradient(135deg, #264f43, #193d32)' }}>
          Back to dashboard
        </button>
      </div>
    )
  }

  // ── ACTIVE CARD ──────────────────────────────────────────────────────────
  const cardGlowClass = lastRating ? RATINGS.find(r => r.value === lastRating)?.glowClass ?? '' : ''

  return (
    <div className="flex flex-col items-center animate-slide-up">
      {/* Progress bar */}
      <div className="mb-8 w-full">
        <div className="mb-2 flex items-center justify-between text-xs" style={{ color: 'var(--ink-muted)' }}>
          <span>Card {currentIndex + 1} of {total}</span>
          <span className="font-semibold" style={{ color: 'var(--accent-gold)' }}>{Math.round(progress)}% done</span>
        </div>
        <div role="progressbar" aria-label="Session progress" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100} className="h-2 w-full overflow-hidden rounded-full" style={{ background: 'var(--border-subtle)' }}>
          <div className="progress-fill h-full rounded-full" style={{ width: `${progress}%` }} />
        </div>
      </div>

      {/* 3-D Flip card */}
      <div key={cardKey} className="w-full cursor-pointer select-none animate-card-deal"
        style={{ perspective: '1400px' }}
        onClick={handleFlip}
        role="button"
        tabIndex={0}
        onKeyDown={(event) => { if (event.key === 'Enter' && event.target === event.currentTarget) { event.preventDefault(); handleFlip() } }}
        aria-label={isFlipped ? 'Showing Bengali. Click to flip back.' : 'Click to reveal Bengali translation.'}>
        <div style={{
          transformStyle: 'preserve-3d',
          transition: 'transform 0.55s cubic-bezier(0.4,0,0.2,1)',
          transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
          position: 'relative',
          minHeight: '320px',
        }}>

          {/* FRONT */}
          <div className="absolute inset-0 flex flex-col items-center justify-center rounded-3xl p-10 shadow-warm-md"
            style={{
              backfaceVisibility: 'hidden',
              borderWidth: 1, borderStyle: 'solid', borderColor: 'var(--border-warm)',
              background: 'rgba(255,252,245,0.95)',
            } as React.CSSProperties}>
            <p className="mb-3 text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--border-warm)' }}>
              {currentIndex + 1} / {total}
            </p>
            <p className="mb-4 text-xs font-bold uppercase tracking-widest" style={{ color: 'var(--accent-gold)' }}>
              English
            </p>
            <h2 className="font-serif text-center text-5xl font-bold leading-tight" style={{ color: 'var(--ink-primary)' }}>
              {current.english_word}
            </h2>
            <div className="mt-12 flex flex-col items-center gap-2">
              <p className="flex items-center gap-1.5 text-xs" style={{ color: 'var(--ink-muted)' }}>
                <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5" />
                </svg>
                Click to reveal translation
              </p>
              <p className="hidden sm:flex items-center gap-1 text-xs" style={{ color: 'var(--border-warm)' }}>
                <kbd className="rounded border px-1.5 py-0.5 font-mono text-xs"
                  style={{ borderColor: 'var(--border-warm)', background: 'var(--parchment-dark)' }}>Space</kbd>
                to flip
              </p>
            </div>
          </div>

          {/* BACK */}
          <div className={`absolute inset-0 flex flex-col items-center justify-center rounded-3xl p-8 shadow-warm-md transition-all duration-300 ${cardGlowClass}`}
            style={{
              backfaceVisibility: 'hidden',
              transform: 'rotateY(180deg)',
              borderWidth: 1, borderStyle: 'solid', borderColor: '#bacba0',
              background: 'linear-gradient(135deg, #f7f9ef, #e9efdb)',
            } as React.CSSProperties}>

            <p className="mb-1 text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--ink-muted)' }}>
              {current.english_word}
            </p>
            <h2 className="font-serif text-center text-5xl font-bold text-gold-shimmer">
              {current.bengali_translation}
            </h2>

            <div className="mt-3 flex items-center gap-3 text-xs" style={{ color: 'var(--ink-muted)' }}>
              <span>Interval: <span className="font-semibold" style={{ color: 'var(--ink-secondary)' }}>{current.review_interval}d</span></span>
              {(current.review_count ?? 0) > 0 && (
                <>
                  <span style={{ color: 'var(--border-warm)' }}>·</span>
                  <span>{Math.round(((current.correct_count ?? 0) / (current.review_count ?? 1)) * 100)}% accuracy</span>
                </>
              )}
              <span style={{ color: 'var(--border-warm)' }}>·</span>
              <MasteryBadge level={deriveMastery({
                review_count: current.review_count ?? 0,
                correct_count: current.correct_count ?? 0,
                review_interval: current.review_interval,
              })} size="sm" />
            </div>

            {/* Rating buttons */}
            <div className="mt-7 grid grid-cols-4 gap-2 w-full" onClick={(e) => e.stopPropagation()}>
              {RATINGS.map((r) => {
                const preview = previewInterval(current.review_interval, r.value)
                return (
                  <button key={r.value} onClick={() => handleRate(r.value)}
                    disabled={isProcessing || !isFlipped} tabIndex={isFlipped ? 0 : -1} id={`rate-${r.value}`}
                    className={r.className} style={r.style}>
                    <span className="text-base">{r.emoji}</span>
                    <span className="text-sm font-bold">{r.label}</span>
                    <span className="text-xs font-medium opacity-70">{preview}d</span>
                    <span className="hidden sm:inline-block mt-0.5 rounded border px-1 text-xs font-mono opacity-50"
                      style={{ borderColor: 'currentColor' }}>{r.key}</span>
                  </button>
                )
              })}
            </div>

            <p className="hidden sm:block mt-3 text-xs" style={{ color: 'var(--border-warm)' }}>
              Press{' '}
              <kbd className="rounded border px-1 font-mono" style={{ borderColor: 'var(--border-warm)', background: 'var(--parchment-dark)' }}>1</kbd>
              {' – '}
              <kbd className="rounded border px-1 font-mono" style={{ borderColor: 'var(--border-warm)', background: 'var(--parchment-dark)' }}>4</kbd>
              {' '}to rate
            </p>
          </div>
        </div>
      </div>

      {total - currentIndex - 1 > 0 && (
        <p className="mt-6 text-xs" style={{ color: 'var(--ink-muted)' }}>
          {total - currentIndex - 1} more {total - currentIndex - 1 === 1 ? 'card' : 'cards'} remaining
        </p>
      )}
    </div>
  )
}
