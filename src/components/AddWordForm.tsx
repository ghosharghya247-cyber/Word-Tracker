'use client'

import { useState, useTransition, useRef } from 'react'
import { useRouter } from 'next/navigation'

export default function AddWordForm() {
  const [word, setWord] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [spellingHint, setSpellingHint] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  const router = useRouter()
  const inputRef = useRef<HTMLInputElement>(null)

  function clearMessages() {
    setError(null)
    setSpellingHint(null)
    setSuccessMsg(null)
  }

  function useCorrectSpelling() {
    if (spellingHint) {
      setWord(spellingHint)
      setSpellingHint(null)
      setError(null)
      inputRef.current?.focus()
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const trimmed = word.trim()
    if (!trimmed) return
    clearMessages()

    startTransition(async () => {
      try {
        const res = await fetch('/api/translate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ word: trimmed }),
        })
        const data = await res.json()

        if (res.status === 422 && data.error === 'spelling_error') {
          setSpellingHint(data.correct_spelling)
          setError(`"${trimmed}" doesn't look right.`)
          return
        }
        if (!res.ok) {
          setError(data.error ?? 'Something went wrong. Please try again.')
          return
        }

        const bengali = data.word?.bengali_translation
        setSuccessMsg(`✓ "${trimmed}" → "${bengali}" saved!`)
        setWord('')
        inputRef.current?.focus()
        router.refresh()
      } catch {
        setError('Network error. Check your connection and try again.')
      }
    })
  }

  return (
    <div className="add-word-form rounded-xl border p-5 sm:p-6 transition-all duration-200"
      style={{ borderColor: 'var(--border-warm)', background: '#fffefa' }}>

      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg shadow-xs"
          style={{ background: 'linear-gradient(135deg, #264f43, #193d32)' }}>
          <svg className="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
        </div>
        <div>
          <h2 className="font-serif text-base font-semibold" style={{ color: 'var(--ink-primary)' }}>
            Add a new word
          </h2>
          <p className="text-xs" style={{ color: 'var(--ink-muted)' }}>
            Spelling is checked, Bengali translation &amp; synonyms fetched automatically.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-start">
        <div className="flex-1 min-w-0">
          <input
            ref={inputRef}
            id="english-word-input"
            type="text"
            value={word}
            aria-label="English word to add"
            onChange={(e) => {
              setWord(e.target.value)
              if (error || successMsg || spellingHint) clearMessages()
            }}
            placeholder="e.g. serendipity"
            disabled={isPending}
            maxLength={100}
            autoComplete="off"
            spellCheck
            className="w-full rounded-xl border px-4 py-2.5 text-sm font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus-visible:outline-2 focus-visible:outline-amber-800 disabled:opacity-50"
            style={{
              borderColor: 'var(--border-warm)',
              background: 'var(--parchment)',
              color: 'var(--ink-primary)',
              '--tw-ring-color': 'rgba(176,124,58,0.3)',
            } as React.CSSProperties}
          />

          {/* Spelling correction */}
          {spellingHint && (
            <div className="mt-2 flex items-center gap-2 flex-wrap">
              <p className="flex items-center gap-1.5 text-xs" style={{ color: '#a07040' }}>
                <svg className="h-3.5 w-3.5 flex-shrink-0" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
                {error} Did you mean
              </p>
              <button type="button" onClick={useCorrectSpelling}
                aria-label={`Use corrected spelling ${spellingHint}`}
                className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-0.5 text-xs font-semibold transition-all duration-200 hover:shadow-xs focus-visible:outline-2 focus-visible:outline-amber-800"
                style={{ borderColor: '#d4a96a', background: '#fef3d6', color: '#7a5020' }}>
                <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                </svg>
                {spellingHint}?
              </button>
            </div>
          )}

          {error && !spellingHint && (
            <p role="alert" className="mt-2 flex items-center gap-1.5 text-xs text-red-600">
              <svg className="h-3.5 w-3.5 flex-shrink-0" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              {error}
            </p>
          )}

          {successMsg && (
            <p role="status" className="mt-2 flex items-center gap-1.5 text-xs text-emerald-700">
              <svg className="h-3.5 w-3.5 flex-shrink-0" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              {successMsg}
            </p>
          )}
        </div>

        <button
          type="submit"
          aria-label="Add word to library"
          disabled={isPending || !word.trim()}
          className="flex-shrink-0 inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-parchment-100 shadow-xs transition-all duration-200 hover:shadow hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0 focus-visible:outline-2 focus-visible:outline-amber-800"
          style={{ background: 'linear-gradient(135deg, #264f43, #193d32)' }}
        >
          {isPending ? (
            <>
              <svg className="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Checking…
            </>
          ) : (
            <>
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              Add word
            </>
          )}
        </button>
      </form>
    </div>
  )
}
