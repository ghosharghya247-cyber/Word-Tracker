'use client'

import { useEffect, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'

interface DiscoveredWord {
  english_word: string
  bengali_translation: string
  reason: string
  synonyms?: string[]
  antonyms?: string[]
}

type WordState = 'idle' | 'adding' | 'added' | 'exists' | 'error'
interface WordStatus { state: WordState; message?: string }

// ── Single word row ─────────────────────────────────────────────────────────
function WordRow({ word, index, onAdd }: {
  word: DiscoveredWord; index: number; onAdd: (word: DiscoveredWord) => Promise<void>
}) {
  const [status, setStatus] = useState<WordStatus>({ state: 'idle' })

  async function handleAdd() {
    setStatus({ state: 'adding' })
    try {
      const res = await fetch('/api/daily-discovery/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          english_word: word.english_word,
          bengali_translation: word.bengali_translation,
          synonyms: word.synonyms ?? [],
          antonyms: word.antonyms ?? [],
        }),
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
    <div className="group transition-colors duration-150 hover:bg-amber-50/40 rounded-lg p-2.5 sm:px-3 sm:py-2"
      style={{ animationDelay: `${index * 50}ms` }}>
      
      {/* Desktop Table Row (sm & above) */}
      <div className="hidden sm:grid sm:grid-cols-12 items-center gap-3">
        {/* Index */}
        <div className="col-span-1 text-center font-bold text-xs" style={{ color: 'var(--accent-gold)' }}>
          {index + 1}
        </div>

        {/* Word */}
        <div className="col-span-3 min-w-0">
          <span className="font-serif text-sm font-semibold capitalize truncate block" style={{ color: 'var(--ink-primary)' }}>
            {word.english_word}
          </span>
        </div>

        {/* Bengali */}
        <div className="col-span-3 min-w-0">
          <span className="text-xs font-medium truncate block" style={{ color: 'var(--accent-gold)' }}>
            {word.bengali_translation}
          </span>
        </div>

        {/* Definition / Context */}
        <div className="col-span-3 min-w-0">
          <p className="text-xs truncate" style={{ color: 'var(--ink-muted)' }} title={word.reason}>
            {word.reason}
          </p>
        </div>

        {/* Action Button */}
        <div className="col-span-2 text-right">
          {isDone ? (
            <span className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${
              status.state === 'added'
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-parchment-100 border border-parchment-300 text-ink-500'
            }`} style={status.state !== 'added' ? { color: 'var(--ink-muted)', borderColor: 'var(--border-warm)' } : {}}>
              {status.state === 'added' ? '✓ Added' : 'In list'}
            </span>
          ) : (
            <button
              onClick={handleAdd}
              disabled={isAdding}
              id={`add-discovery-word-${index}`}
              aria-label={`Add ${word.english_word} to your library`}
              className="inline-flex items-center gap-1 rounded-md px-3 py-1 text-xs font-semibold text-parchment-50 shadow-xs transition-all duration-150 hover:shadow hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-amber-800"
              style={{ background: 'linear-gradient(135deg, #6a4b22, #3d2b22)' }}
            >
              {isAdding ? 'Adding…' : '+ Add'}
            </button>
          )}
        </div>
      </div>

      {/* Mobile Compact 2-Line Layout (below sm) */}
      <div className="flex sm:hidden items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2">
            <span className="text-xs font-bold" style={{ color: 'var(--accent-gold)' }}>
              {index + 1}.
            </span>
            <span className="font-serif text-sm font-semibold capitalize" style={{ color: 'var(--ink-primary)' }}>
              {word.english_word}
            </span>
            <span className="text-xs font-medium" style={{ color: 'var(--accent-gold)' }}>
              ({word.bengali_translation})
            </span>
          </div>
          <p className="mt-0.5 text-xs leading-tight" style={{ color: 'var(--ink-muted)' }}>
            {word.reason}
          </p>
        </div>

        <div className="flex-shrink-0 pt-0.5">
          {isDone ? (
            <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium ${
              status.state === 'added'
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-parchment-100 border border-parchment-300 text-ink-500'
            }`}>
              {status.state === 'added' ? '✓ Added' : 'In list'}
            </span>
          ) : (
            <button
              onClick={handleAdd}
              disabled={isAdding}
              id={`add-discovery-word-${index}`}
              aria-label={`Add ${word.english_word} to your library`}
              className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold text-parchment-50 shadow-xs transition-all duration-150 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-amber-800"
              style={{ background: 'linear-gradient(135deg, #6a4b22, #3d2b22)' }}
            >
              {isAdding ? 'Adding…' : '+ Add'}
            </button>
          )}
        </div>
      </div>

      {status.state === 'error' && (
        <p className="mt-1 text-xs text-red-600 flex items-center gap-1 px-1">
          <svg className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          {status.message}
        </p>
      )}
    </div>
  )
}

// ── Skeleton ────────────────────────────────────────────────────────────────
function SkeletonRow({ index }: { index: number }) {
  return (
    <div className="p-2.5 sm:px-3 sm:py-2 rounded-lg" style={{ animationDelay: `${index * 50}ms` }}>
      <div className="hidden sm:grid sm:grid-cols-12 items-center gap-3">
        <div className="col-span-1 h-4 w-4 rounded-md skeleton mx-auto" />
        <div className="col-span-3 h-4 w-24 rounded-md skeleton" />
        <div className="col-span-3 h-3.5 w-20 rounded-md skeleton" />
        <div className="col-span-3 h-3 w-3/4 rounded-md skeleton" />
        <div className="col-span-2 h-6 w-14 rounded-md skeleton ml-auto" />
      </div>
      <div className="flex sm:hidden items-center justify-between gap-3">
        <div className="space-y-1 flex-1">
          <div className="h-4 w-32 rounded-md skeleton" />
          <div className="h-3 w-full rounded-md skeleton" />
        </div>
        <div className="h-6 w-14 rounded-md skeleton flex-shrink-0" />
      </div>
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
      .then((d) => {
        if (d.error) {
          setError(d.error)
          setWords([])
        } else {
          setWords(d.words ?? [])
        }
        setLoading(false)
      })
      .catch(() => { setError('Network error — check your connection'); setLoading(false) })
  }

  useEffect(() => { load() }, [])

  async function handleWordAdded() {
    setAddedCount((c) => c + 1)
    startTransition(() => router.refresh())
  }

  return (
    <section id="daily-discovery"
      className="rounded-xl border p-4 sm:p-5 transition-all duration-200"
      style={{ borderColor: 'var(--border-warm)', background: 'rgba(255,252,245,0.85)' }}>

      {/* Header */}
      <div className="flex items-center justify-between pb-3 mb-2 border-b"
        style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg shadow-xs"
            style={{ background: 'linear-gradient(135deg, #6a4b22, #3d2b22)' }}>
            <svg className="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round"
                d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
            </svg>
          </div>
          <div>
            <h2 className="font-serif text-base font-semibold" style={{ color: 'var(--ink-primary)' }}>
              Daily Discovery
            </h2>
            <p className="text-xs" style={{ color: 'var(--ink-muted)' }}>
              5 new words selected for you
            </p>
          </div>
        </div>

        {!loading && !error && words.length > 0 && (
          <div className="flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium"
            style={{ borderColor: 'var(--border-warm)', color: 'var(--accent-gold)', background: '#fef9ee' }}>
            <span className="inline-block h-1.5 w-1.5 rounded-full animate-pulse" style={{ background: 'var(--accent-gold)' }} />
            {addedCount > 0 ? `${addedCount} added today` : '5 words'}
          </div>
        )}
      </div>

      {/* Table Header (Desktop) */}
      {!loading && !error && words.length > 0 && (
        <div className="hidden sm:grid sm:grid-cols-12 items-center gap-3 px-3 py-1.5 mb-1 text-[11px] uppercase tracking-wider font-semibold border-b"
          style={{ borderColor: 'var(--border-subtle)', color: 'var(--ink-muted)' }}>
          <div className="col-span-1 text-center">#</div>
          <div className="col-span-3">Word</div>
          <div className="col-span-3">বাংলা</div>
          <div className="col-span-3">Definition</div>
          <div className="col-span-2 text-right">Action</div>
        </div>
      )}

      {/* Content List / Table */}
      {loading ? (
        <div className="divide-y divide-[var(--border-subtle)]">
          {Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} index={i} />)}
        </div>
      ) : error ? (
        <div className="rounded-lg border px-4 py-5 text-center"
          style={{ borderColor: '#f0b8b8', background: '#fff5f5' }}>
          <p className="text-xs font-semibold text-red-700">Could not load today&apos;s discoveries</p>
          <p className="text-[11px] text-red-500 mt-0.5">{error}</p>
          <button onClick={load}
            className="mt-2.5 inline-flex items-center gap-1 rounded-md bg-red-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-red-700 transition-colors">
            <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Retry
          </button>
        </div>
      ) : words.length === 0 ? (
        <div className="rounded-lg border px-4 py-5 text-center"
          style={{ borderColor: 'var(--border-warm)', background: 'var(--parchment-dark)' }}>
          <p className="text-xs font-medium" style={{ color: 'var(--ink-secondary)' }}>
            No discovery words available right now. Check back tomorrow!
          </p>
          <button onClick={load} className="mt-2 text-xs font-semibold underline" style={{ color: 'var(--accent-gold)' }}>
            Refresh recommendations
          </button>
        </div>
      ) : (
        <div className="divide-y divide-[var(--border-subtle)]">
          {words.map((word, i) => (
            <WordRow key={word.english_word} word={word} index={i} onAdd={handleWordAdded} />
          ))}
        </div>
      )}
    </section>
  )
}
