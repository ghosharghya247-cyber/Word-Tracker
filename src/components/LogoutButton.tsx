'use client'

import { useTransition } from 'react'
import { logout } from '@/app/auth/actions'

export default function LogoutButton() {
  const [isPending, startTransition] = useTransition()

  function handleLogout() {
    startTransition(async () => { await logout() })
  }

  return (
    <button
      onClick={handleLogout}
      disabled={isPending}
      className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium shadow-warm-sm transition-all duration-200 hover:shadow-warm disabled:opacity-50 disabled:cursor-not-allowed"
      style={{
        borderColor: 'var(--border-warm)',
        background: 'var(--parchment)',
        color: 'var(--ink-secondary)',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.borderColor = '#d09090'
        e.currentTarget.style.background = '#fff5f5'
        e.currentTarget.style.color = '#8b2b2b'
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.borderColor = 'var(--border-warm)'
        e.currentTarget.style.background = 'var(--parchment)'
        e.currentTarget.style.color = 'var(--ink-secondary)'
      }}
    >
      {isPending ? (
        <>
          <svg className="h-3.5 w-3.5 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          Signing out…
        </>
      ) : (
        <>
          <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round"
              d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
          Sign out
        </>
      )}
    </button>
  )
}
