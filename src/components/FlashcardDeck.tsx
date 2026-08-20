'use client'

import { useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import type { Word } from '@/types/word'

interface Props { words: Word[] }
type Action = 'remembered' | 'forgot'
interface SessionResult { word: Word; action: Action }

export default function FlashcardDeck({ words }: Props) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isFlipped, setIsFlipped] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [results, setResults] = useState<SessionResult[]>([])
  const [isComplete, setIsComplete] = useState(false)
  const router = useRouter()

  const total = words.length
  const current = words[currentIndex]
  const progress = (currentIndex / total) * 100

  const handleFlip = useCallback(() => {
    if (!isProcessing) setIsFlipped((f) => !f)
  }, [isProcessing])

  const handleAction = useCallback(
    async (action: Action) => {
      if (isProcessing || !isFlipped) return
      setIsProcessing(true)
      try {
        await fetch(`/api/words/${current.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action }),
        })
      } catch { /* continue even on network fail */ }

      setResults((prev) => [...prev, { word: current, action }])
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

  /* ── Session complete ─────────────────────────────────────────────── */
  if (isComplete) {
    const rememberedCount = results.filter((r) => r.action === 'remembered').length
    const forgotCount = results.filter((r) => r.action === 'forgot').length

    return (
      <div className="flex flex-col items-center text-center animate-slide-up">
        <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-2xl text-4xl shadow-warm"
          style={{ background: 'linear-gradient(135deg, #fef9ee, #fdf3d8)' }}>
          ✨
        </div>
        <h1 className="font-serif text-2xl font-bold" style={{ color: 'var(--ink-primary)' }}>
          Session complete!
        </h1>
        <p className="mt-2 text-sm" style={{ color: 'var(--ink-muted)' }}>
          You reviewed {total} {total === 1 ? 'word' : 'words'}.
        </p>

        {/* Score */}
        <div className="mt-6 flex gap-4">
          <div className="flex flex-col items-center rounded-2xl border border-emerald-200 bg-emerald-50 px-8 py-4">
            <span className="text-3xl font-bold text-emerald-700">{rememberedCount}</span>
            <span className="mt-1 text-xs font-medium text-emerald-600">Remembered</span>
          </div>
          <div className="flex flex-col items-center rounded-2xl border px-8 py-4"
            style={{ borderColor: '#f0c0b0', background: '#fdf4f0' }}>
            <span className="text-3xl font-bold" style={{ color: 'var(--accent-crimson)' }}>{forgotCount}</span>
            <span className="mt-1 text-xs font-medium" style={{ color: '#c06040' }}>Forgot</span>
          </div>
        </div>

        {/* Recap */}
        <div className="mt-8 w-full max-w-sm space-y-2 text-left">
          {results.map(({ word, action }) => (
            <div key={word.id}
              className={`flex items-center justify-between rounded-xl border px-4 py-2.5 text-sm ${
                action === 'remembered'
                  ? 'border-emerald-100 bg-emerald-50/60'
                  : 'border-rose-100 bg-rose-50/40'
              }`}>
              <div>
                <span className="font-serif font-semibold" style={{ color: 'var(--ink-primary)' }}>
                  {word.english_word}
                </span>
                <span className="mx-2" style={{ color: 'var(--border-warm)' }}>→</span>
                <span style={{ color: 'var(--accent-gold)' }}>{word.bengali_translation}</span>
              </div>
              <span className="ml-3 text-base">{action === 'remembered' ? '✅' : '❌'}</span>
            </div>
          ))}
        </div>

        <button onClick={() => router.push('/dashboard')}
          className="mt-10 inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold text-parchment-50 shadow-warm transition-all duration-200 hover:shadow-warm-md hover:-translate-y-0.5 active:translate-y-0"
          style={{ background: 'linear-gradient(135deg, #6a4b22, #3d2b22)' }}>
          Back to dashboard
        </button>
      </div>
    )
  }

  /* ── Active flashcard ─────────────────────────────────────────────── */
  return (
    <div className="flex flex-col items-center animate-slide-up">
      {/* Progress */}
      <div className="mb-8 w-full">
        <div className="mb-2 flex items-center justify-between text-xs"
          style={{ color: 'var(--ink-muted)' }}>
          <span>Card {currentIndex + 1} of {total}</span>
          <span>{Math.round(progress)}% done</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full"
          style={{ background: 'var(--border-subtle, #f0e6d4)' }}>
          <div className="h-full rounded-full transition-all duration-500"
            style={{ width: `${progress}%`, background: 'linear-gradient(90deg, #8a6b55, #5c4234)' }} />
        </div>
      </div>

      {/* 3-D flip card */}
      <div className="w-full cursor-pointer select-none" style={{ perspective: '1200px' }}
        onClick={handleFlip} role="button"
        aria-label={isFlipped ? 'Showing Bengali. Click to flip back.' : 'Click to reveal Bengali translation.'}>
        <div style={{
          transformStyle: 'preserve-3d',
          transition: 'transform 0.55s cubic-bezier(0.4, 0, 0.2, 1)',
          transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
          position: 'relative',
          minHeight: '300px',
        }}>

          {/* FRONT — English */}
          <div style={{ backfaceVisibility: 'hidden' }}
            className="absolute inset-0 flex flex-col items-center justify-center rounded-3xl p-10 shadow-warm-md"
            style={{
              borderWidth: 1,
              borderStyle: 'solid',
              borderColor: 'var(--border-warm)',
              background: 'rgba(255,252,245,0.92)',
            } as React.CSSProperties}>
            <p className="mb-4 text-xs font-bold uppercase tracking-widest"
              style={{ color: 'var(--accent-gold)' }}>
              English
            </p>
            <h2 className="font-serif text-center text-4xl font-bold"
              style={{ color: 'var(--ink-primary)' }}>
              {current.english_word}
            </h2>
            <p className="mt-8 flex items-center gap-1.5 text-xs" style={{ color: 'var(--ink-muted)' }}>
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5" />
              </svg>
              Click to reveal translation
            </p>
          </div>

          {/* BACK — Bengali */}
          <div style={{
            backfaceVisibility: 'hidden',
            transform: 'rotateY(180deg)',
          }}
            className="absolute inset-0 flex flex-col items-center justify-center rounded-3xl p-10 shadow-warm-md"
            style={{
              borderWidth: 1,
              borderStyle: 'solid',
              borderColor: '#ddb96a',
              background: 'linear-gradient(135deg, rgba(254,249,238,0.95), rgba(253,243,216,0.95))',
            } as React.CSSProperties}>
            <p className="mb-2 text-xs font-semibold uppercase tracking-widest"
              style={{ color: 'var(--ink-muted)' }}>
              {current.english_word}
            </p>
            <h2 className="font-serif text-center text-4xl font-bold"
              style={{ color: 'var(--accent-gold)' }}>
              {current.bengali_translation}
            </h2>
            <p className="mt-3 text-xs" style={{ color: 'var(--ink-muted)' }}>
              Interval:{' '}
              <span className="font-semibold" style={{ color: 'var(--ink-secondary)' }}>
                {current.review_interval}d
              </span>
            </p>

            {/* Action buttons */}
            <div className="mt-8 flex gap-4" onClick={(e) => e.stopPropagation()}>
              <button onClick={() => handleAction('forgot')} disabled={isProcessing}
                className="flex items-center gap-2 rounded-2xl border-2 px-7 py-3 text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 hover:shadow-warm active:translate-y-0 disabled:opacity-40 disabled:cursor-not-allowed"
                style={{ borderColor: '#f0c0b0', background: 'white', color: '#8b2b2b' }}>
                <span className="text-base">❌</span>
                Forgot
              </button>
              <button onClick={() => handleAction('remembered')} disabled={isProcessing}
                className="flex items-center gap-2 rounded-2xl px-7 py-3 text-sm font-semibold text-parchment-50 shadow-warm transition-all duration-200 hover:shadow-warm-md hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-40 disabled:cursor-not-allowed"
                style={{ background: 'linear-gradient(135deg, #3d8a55, #1c5c34)' }}>
                <span className="text-base">✅</span>
                Remembered
              </button>
            </div>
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
