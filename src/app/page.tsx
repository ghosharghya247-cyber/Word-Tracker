import Link from 'next/link'
import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'

export default async function HomePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (user) redirect('/dashboard')

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 py-24"
      style={{ background: 'var(--parchment)' }}>
      {/* Background ambient light */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden -z-10">
        <div className="absolute -top-40 -right-40 h-96 w-96 rounded-full opacity-30 blur-3xl"
          style={{ background: 'radial-gradient(circle, #d4a96a 0%, transparent 70%)' }} />
        <div className="absolute -bottom-40 -left-40 h-96 w-96 rounded-full opacity-20 blur-3xl"
          style={{ background: 'radial-gradient(circle, #c4855a 0%, transparent 70%)' }} />
      </div>

      <div className="w-full max-w-2xl text-center">
        {/* Logo / Icon */}
        <div className="mx-auto mb-8 flex h-16 w-16 items-center justify-center rounded-2xl shadow-sm"
          style={{ background: 'linear-gradient(135deg, #6a4b22, #3d2b22)' }}>
          <svg
            className="h-8 w-8 text-white"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
            />
          </svg>
        </div>

        <h1 className="font-serif text-5xl font-bold tracking-tight sm:text-6xl" style={{ color: 'var(--ink-primary)' }}>
          Word{' '}
          <span style={{ color: 'var(--accent-gold)' }}>
            Tracker
          </span>
        </h1>

        <p className="mt-6 text-lg leading-8 max-w-prose mx-auto" style={{ color: 'var(--ink-secondary)' }}>
          A calm, academic workspace to track your active reading vocabulary, notes, and daily
          spaced-repetition progress.
        </p>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            href="/signup"
            className="w-full sm:w-auto inline-flex items-center justify-center rounded-xl px-8 py-3.5 text-sm font-semibold text-parchment-50 shadow-sm transition-all duration-200 hover:shadow hover:-translate-y-0.5 active:translate-y-0"
            style={{ background: 'linear-gradient(135deg, #6a4b22, #3d2b22)' }}
          >
            Get started for free
          </Link>
          <Link
            href="/login"
            className="w-full sm:w-auto inline-flex items-center justify-center rounded-xl border px-8 py-3.5 text-sm font-semibold shadow-sm transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0"
            style={{ borderColor: 'var(--border-warm)', background: 'var(--parchment-dark)', color: 'var(--ink-primary)' }}
          >
            Sign in
          </Link>
        </div>

        <p className="mt-8 text-xs" style={{ color: 'var(--ink-muted)' }}>
          Your personal English → Bengali reading companion
        </p>
      </div>
    </main>
  )
}
