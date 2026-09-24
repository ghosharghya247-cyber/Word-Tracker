import Link from 'next/link'
import { Brand } from './AppShell'
import Icon from './Icon'

export default function AuthFrame({ children, mode }: { children: React.ReactNode; mode: 'login' | 'signup' }) {
  return <main className="auth-page"><section className="auth-story"><Brand /><div className="auth-story-copy"><span className="eyebrow">A LITTLE CURIOSITY GOES A LONG WAY</span><h1>Make room<br />for a little<br /><em>wonder.</em></h1><div className="auth-word"><span>জিজ্ঞাসা</span><small>curiosity · noun</small><p>The beginning of every good story.</p></div></div><div className="auth-story-footer"><Icon name="leaf" size={20} /> One word today. A world tomorrow.</div><div className="auth-orbit" aria-hidden="true" /></section><section className="auth-form-section"><Link href="/" className="auth-back">← Back to the beginning</Link><div className="auth-form-wrap"><span className="eyebrow">YOUR PERSONAL VOCABULARY STUDIO</span><h2>{mode === 'login' ? 'Hello again.' : 'A fresh beginning.'}</h2><p>{mode === 'login' ? 'Your words are waiting. Let’s pick up where you left off.' : 'Start a collection of words that means something to you.'}</p>{children}</div><div className="auth-bottom">English ↔ Bengali <span>Learn at your own pace.</span></div></section></main>
}
