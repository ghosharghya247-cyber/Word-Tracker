'use client'

import { useEffect, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'

interface DiscoveredWord {
  english_word: string
  bengali_translation: string
  reason: string
}

type WordState = 'idle' | 'adding' | 'added' | 'exists' | 'error'
interface WordStatus { state: WordState; message?: string }

// ── Single word card ────────────────────────────────────────────────────────
function WordCard({ word, index, onAdd }: {
  word: DiscoveredWord; index: number; onAdd: (word: DiscoveredWord) => Promise<void>
}) {
  const [status, setStatus] = useState<WordStatus>({ state: 'idle' })

  // Warm ink palette per card
  const palettes = [
    { bg: 'linear-gradient(135deg,#fef9ee,#fdf3d8)', border: '#ddb96a', num: 'linear-gradient(135deg,#8a6b55,#5c4234)' },
    { bg: 'linear-gradient(135deg,#fdf4f0,#faeae4)', border: '#d49a80', num: 'linear-gradient(135deg,#8b4a3a,#5c2a22)' },
    { bg: 'linear-gradient(135deg,#fdf8f0,#f8efd8)', border: '#c8a96a', num: 'linear-gradient(135deg,#7a5a2a,#4d3818)' },
    { bg: 'linear-gradient(135deg,#f8f4ee,#f0e8d4)', border: '#c0986a', num: 'linear-gradient(135deg,#6a5034,#3d2e1c)' },
    { bg: 'linear-gradient(135deg,#fdf0f8,#f8e4f0)', border: '#c88ab0', num: 'linear-gradient(135deg,#7a4a6a,#4d2e44)' },
  ]
  const p = palettes[index % palettes.length]

  async function handleAdd() {
    setStatus({ state: 'adding' })
    try {
      const res = await fetch('/api/daily-discovery/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ english_word: word.english_word, bengali_translation: word.bengali_translation }),
      })
      const data = await res.json()
      if (res.status === 409) setStatus({ state: 'exists', message: 'Already in your list' })
      else if (!res.ok) setStatus({ state: 'error', message: data.error ?? 'Failed to add' })
      else { setStatus({ state: 'added' }); await onAdd(word) }
    } catch {
      setStatus({ state: 'error', message: 'Network error' })
    }
  }

  const isDone = status.state === 'added' || status.state === 'exists'
  const isAdding = status.state === 'adding'

  return (
    <div className="group flex items-start gap-4 rounded-2xl border p-4 transition-all duration-300 hover:shadow-warm hover:-translate-y-0.5"
      style={{ background: p.bg, borderColor: p.border, animationDelay: `${index * 80}ms` }}>
      {/* Number */}
      <div className="flex-shrink-0 flex h-8 w-8 items-center justify-center rounded-xl text-xs font-bold text-parchment-50 shadow-warm-sm"
        style={{ background: p.num }}>
        {index + 1}
      </div>

      {/* Content */}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-2">
          <span className="font-serif text-base font-semibold capitalize" style={{ color: 'var(--ink-primary)' }}>
            {word.english_word}
          </span>
          <span className="text-sm font-medium" style={{ color: 'var(--accent-gold)' }}>
            {word.bengali_translation}
          </span>
        </div>
        <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--ink-muted)' }}>{word.reason}</p>
        {status.state === 'error' && (
          <p className="mt-1.5 text-xs text-red-600 flex items-center gap-1">
            <svg className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            {status.message}
          </p>
        )}
      </div>

      {/* Button */}
      <div className="flex-shrink-0">
        {isDone ? (
          <div className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium ${
            status.state === 'added'
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-parchment-100 border-parchment-300 text-ink-500'
          }`} style={status.state !== 'added' ? { color: 'var(--ink-muted)', borderColor: 'var(--border-warm)' } : {}}>
            {status.state === 'added' ? (
              <><svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>Added!</>
            ) : (
              <><svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm-1-9a1 1 0 112 0v3a1 1 0 11-2 0V9zm1-5a1 1 0 100 2 1 1 0 000-2z" clipRule="evenodd" />
              </svg>In list</>
            )}
          </div>
        ) : (
          <button onClick={handleAdd} disabled={isAdding}
            id={`add-discovery-word-${index}`}
            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-parchment-50 shadow-warm-sm transition-all duration-200 hover:shadow-warm hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-60 disabled:cursor-not-allowed"
            style={{ background: 'linear-gradient(135deg, #6a4b22, #3d2b22)' }}>
            {isAdding ? (
              <><svg className="h-3 w-3 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>Adding…</>
            ) : (
              <><svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>Add to my list</>
            )}
          </button>
        )}
      </div>
    </div>
  )
}

// ── Skeleton ────────────────────────────────────────────────────────────────
function SkeletonCard({ index }: { index: number }) {
  return (
    <div className="flex items-start gap-4 rounded-2xl border p-4"
      style={{ borderColor: 'var(--border-subtle)', background: 'rgba(255,252,245,0.7)', animationDelay: `${index * 60}ms` }}>
      <div className="h-8 w-8 rounded-xl skeleton flex-shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="flex gap-3 items-center">
          <div className="h-4 w-28 rounded-md skeleton" />
          <div className="h-3.5 w-20 rounded-md skeleton" />
        </div>
        <div className="h-3 w-3/4 rounded-md skeleton" />
      </div>
      <div className="h-7 w-24 rounded-xl skeleton flex-shrink-0" />
    </div>
  )
}

// ── Main component ──────────────────────────────────────────────────────────
export default function DailyDiscovery() {
  const [words, setWords] = useState<DiscoveredWord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [addedCount, setAddedCount] = useState(0)
  const [, startTransition] = useTransition()
  const router = useRouter()

  function load() {
    setLoading(true)
    setError(null)
    fetch('/api/daily-discovery')
      .then((r) => r.json())
      .then((d) => { setWords(d.words ?? []); setLoading(false) })
      .catch(() => { setError('Network error — check your connection'); setLoading(false) })
  }

  useEffect(() => { load() }, [])

  async function handleWordAdded() {
    setAddedCount((c) => c + 1)
    startTransition(() => router.refresh())
  }

  return (
    <section id="daily-discovery"
      className="rounded-2xl border p-6 transition-all duration-300"
      style={{ borderColor: 'var(--border-warm)', background: 'rgba(255,252,245,0.85)' }}>

      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl shadow-warm"
            style={{ background: 'linear-gradient(135deg, #6a4b22, #3d2b22)' }}>
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="white" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round"
                d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
            </svg>
          </div>
          <div>
            <h2 className="font-serif text-base font-semibold" style={{ color: 'var(--ink-primary)' }}>
              Daily Discovery
            </h2>
            <p className="text-xs" style={{ color: 'var(--ink-muted)' }}>
              5 words curated for you today · refreshes at midnight
            </p>
          </div>
        </div>

        {!loading && !error && (
          <div className="hidden sm:flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium"
            style={{ borderColor: 'var(--border-warm)', color: 'var(--accent-gold)', background: '#fef9ee' }}>
            <span className="inline-block h-1.5 w-1.5 rounded-full animate-pulse" style={{ background: 'var(--accent-gold)' }} />
            {addedCount > 0 ? `${addedCount} added today` : 'AI-powered'}
          </div>
        )}
      </div>

      {/* Content */}
      {loading ? (
        <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <SkeletonCard key={i} index={i} />)}</div>
      ) : error ? (
        <div className="rounded-xl border px-4 py-6 text-center"
          style={{ borderColor: '#f0b8b8', background: '#fff5f5' }}>
          <div className="text-2xl mb-2">📕</div>
          <p className="text-sm font-medium text-red-700">Could not load today&apos;s words</p>
          <p className="text-xs text-red-500 mt-1">{error}</p>
          <button onClick={load}
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700 transition-colors">
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Retry
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {words.map((word, i) => (
            <WordCard key={word.english_word} word={word} index={i} onAdd={handleWordAdded} />
          ))}
        </div>
      )}
    </section>
  )
}
