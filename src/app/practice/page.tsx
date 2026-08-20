import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/utils/supabase/server'
import ChatInterface from '@/components/ChatInterface'

export default async function PracticePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // Pass word count so the client can show a warning if empty
  const { count } = await supabase
    .from('words')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)

  return (
    <div className="flex h-screen flex-col" style={{ background: 'var(--parchment)' }}>
      {/* Ambient blobs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden -z-10">
        <div className="absolute -top-32 -right-32 h-96 w-96 rounded-full opacity-25 blur-3xl"
          style={{ background: 'radial-gradient(circle, #d4a96a 0%, transparent 70%)' }} />
        <div className="absolute -bottom-32 -left-32 h-96 w-96 rounded-full opacity-20 blur-3xl"
          style={{ background: 'radial-gradient(circle, #c4855a 0%, transparent 70%)' }} />
      </div>

      {/* Navbar */}
      <header className="flex-shrink-0 border-b backdrop-blur-xl z-40"
        style={{ borderColor: 'var(--border-warm)', background: 'rgba(253,248,240,0.85)' }}>
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-3.5">
          <Link
            href="/dashboard"
            className="flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium shadow-warm-sm transition-all duration-200 hover:shadow-warm"
            style={{ borderColor: 'var(--border-warm)', background: 'var(--parchment)', color: 'var(--ink-secondary)' }}
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Dashboard
          </Link>

          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg shadow-warm-sm"
              style={{ background: 'linear-gradient(135deg, #8b2b2b, #5c1c1c)' }}>
              <svg className="h-4 w-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
            </div>
            <span className="font-serif text-sm font-semibold text-slate-900" style={{ color: 'var(--ink-primary)' }}>
              Practice with Rex
            </span>
          </div>

          <div className="w-24" />
        </div>
      </header>

      {/* Chat fills remaining height */}
      <ChatInterface wordCount={count ?? 0} />
    </div>
  )
}
