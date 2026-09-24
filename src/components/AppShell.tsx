'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import Icon, { type IconName } from './Icon'
import LogoutButton from './LogoutButton'

const routes: { href: string; label: string; detail: string; icon: IconName }[] = [
  { href: '/dashboard', label: 'Overview', detail: 'Your daily learning space', icon: 'grid' },
  { href: '/my-words', label: 'My vocabulary', detail: 'Explore your word collection', icon: 'book' },
  { href: '/flashcards', label: 'Flashcards', detail: 'Make your words stick', icon: 'cards' },
  { href: '/practice', label: 'Practice with Rex', detail: 'Learn through conversation', icon: 'chat' },
  { href: '/progress', label: 'Your progress', detail: 'See how far you have come', icon: 'chart' },
]

export function Brand({ href = '/' }: { href?: string }) {
  return <Link href={href} className="studio-brand" aria-label="Word Tracker home"><span className="brand-mark"><Icon name="book" size={23} /></span><span>word<span className="brand-light">tracker</span><small>A LITTLE EVERY DAY.</small></span></Link>
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const [focus, setFocus] = useState(false)
  const [query, setQuery] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const search = useRef<HTMLInputElement>(null)
  const active = routes.find(route => pathname.startsWith(route.href)) ?? routes[0]
  const results = routes.filter(route => `${route.label} ${route.detail}`.toLowerCase().includes(query.toLowerCase()))

  function openSearch() { setQuery(''); dialog.current?.showModal(); search.current?.focus() }
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key === 'k') { event.preventDefault(); setQuery(''); dialog.current?.showModal(); search.current?.focus() }
      if (event.key === 'Escape') setFocus(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  return <div className={`studio-app ${focus ? 'is-focused' : ''}`}>
    <a href="#workspace" className="skip-link">Skip to content</a>
    <aside className="studio-sidebar">
      <Brand href="/dashboard" />
      <div className="sidebar-caption">YOUR LEARNING SPACE</div>
      <nav aria-label="Main navigation">{routes.map(route => <Link key={route.href} href={route.href} aria-current={active.href === route.href ? 'page' : undefined} className={`studio-nav-link ${active.href === route.href ? 'active' : ''}`}><Icon name={route.icon} /><span>{route.label}</span>{active.href === route.href && <span className="nav-dot" />}</Link>)}</nav>
      <div className="sidebar-note"><Icon name="leaf" size={26} /><p>Small steps.<br /><em>Extraordinary growth.</em></p><span>One word today. A world tomorrow.</span><Link href="/dashboard#add-word-section">Plant a new word <Icon name="arrow" size={15} /></Link></div>
      <div className="sidebar-footer"><span className="language-pair">EN <span>↔</span> বাংলা</span><LogoutButton /></div>
    </aside>
    <div className="studio-workspace" id="workspace" tabIndex={-1}>
      <header className="studio-topbar">
        <div className="topbar-breadcrumb"><span>My workspace</span><span>/</span><strong>{active.label}</strong></div>
        <div className="topbar-actions"><button className="search-trigger" onClick={openSearch} aria-label="Search pages"><Icon name="search" size={16} /><span>Jump to…</span><kbd>⌘ / Ctrl K</kbd></button><button className={`icon-button ${focus ? 'selected' : ''}`} onClick={() => setFocus(!focus)} aria-label={focus ? 'Exit focus mode' : 'Enter focus mode'} aria-pressed={focus} title="Focus mode (Esc to exit)"><Icon name="focus" size={19} /></button><details className="account-menu"><summary className="workspace-avatar" aria-label="Account options"><Icon name="leaf" size={19} /></summary><div><span>Your learning space</span><LogoutButton /></div></details></div>
      </header>
      <div className="studio-route" key={pathname}>{children}</div>
      <footer className="workspace-footer"><span>Made for curious minds.</span><span>English <span aria-hidden="true">↔</span> Bengali</span></footer>
    </div>
    <nav className="mobile-nav" aria-label="Mobile navigation">{routes.map(route => <Link key={route.href} href={route.href} aria-current={active.href === route.href ? 'page' : undefined}><Icon name={route.icon} size={20} /><span>{route.label === 'Practice with Rex' ? 'Rex' : route.label === 'My vocabulary' ? 'Words' : route.label === 'Your progress' ? 'Progress' : route.label}</span></Link>)}</nav>
    <dialog aria-label="Jump to a page" ref={dialog} className="command-dialog" onClick={event => { if (event.target === event.currentTarget) dialog.current?.close() }}>
      <div className="command-search"><Icon name="search" /><input ref={search} value={query} onChange={event => setQuery(event.target.value)} placeholder="Where would you like to go?" aria-label="Search pages" onKeyDown={event => { if (event.key === 'Enter' && results[0]) { dialog.current?.close(); router.push(results[0].href) } }} /><button className="icon-button" onClick={() => dialog.current?.close()} aria-label="Close search"><Icon name="close" size={18} /></button></div>
      <div className="command-results">{results.map(route => <Link href={route.href} key={route.href} onClick={() => dialog.current?.close()}><Icon name={route.icon} /><span><strong>{route.label}</strong><small>{route.detail}</small></span><Icon name="arrow" size={16} /></Link>)}{results.length === 0 && <p>No pages found. Try “words” or “practice”.</p>}</div>
      <div className="command-hint">Enter to open the first result <span>Esc to close</span></div>
    </dialog>
  </div>
}
