'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'

export default function DeleteWordButton({ id }: { id: string }) {
  const [confirming, setConfirming] = useState(false)
  const [isPending, startTransition] = useTransition()
  const router = useRouter()

  function handleFirstClick() {
    setConfirming(true)
    setTimeout(() => setConfirming(false), 3000)
  }

  function handleConfirm() {
    startTransition(async () => {
      await fetch(`/api/words/${id}`, { method: 'DELETE' })
      router.refresh()
    })
  }

  if (confirming) {
    return (
      <button onClick={handleConfirm} disabled={isPending}
        title="Confirm delete"
        className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 disabled:opacity-60"
        style={{ background: 'linear-gradient(135deg, #8b2b2b, #5c1c1c)' }}>
        {isPending ? (
          <svg className="h-3.5 w-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
        ) : (
          <>
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
            Confirm
          </>
        )}
      </button>
    )
  }

  return (
    <button onClick={handleFirstClick} title="Delete word"
      className="rounded-lg p-1.5 transition-all duration-200 hover:scale-110"
      style={{ color: 'var(--border-warm)' }}
      onMouseEnter={(e) => { e.currentTarget.style.color = '#8b2b2b'; e.currentTarget.style.background = '#fff0f0' }}
      onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--border-warm)'; e.currentTarget.style.background = 'transparent' }}>
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round"
          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
      </svg>
    </button>
  )
}
