import Link from 'next/link'
import { Brand } from './AppShell'
import Icon, { type IconName } from './Icon'
import WordPreview from './WordPreview'

export default function LandingPage() {
  const features: { n: string; icon: IconName; title: string; text: string; tag: string }[] = [
    { n: '01', icon: 'book', title: 'Collect your curiosities.', text: 'Save a word. Discover its Bengali meaning, synonyms, and antonyms. Build a collection that is entirely yours.', tag: 'YOUR PERSONAL VOCABULARY' },
    { n: '02', icon: 'cards', title: 'Make the meaning stick.', text: 'Turn a fleeting encounter into lasting knowledge with flashcards that return when you need them.', tag: 'SPACED REPETITION' },
    { n: '03', icon: 'chat', title: 'Find your own voice.', text: 'Put your vocabulary into conversation with Rex, your AI practice partner. A little challenge goes a long way.', tag: 'PRACTICE WITH PURPOSE' },
  ]
  return <div className="landing-page">
    <header className="landing-nav"><Brand /><nav aria-label="Primary navigation"><a href="#how-it-works" className="landing-how">The experience</a><Link href="/login">Sign in</Link><Link className="studio-button small" href="/signup">Start your collection <Icon name="arrow" size={16} /></Link></nav></header>
    <main>
      <section className="landing-hero">
        <div className="hero-copy"><div className="eyebrow"><span className="live-dot" /> FOR THE LOVE OF WORDS</div><h1>A new word.<br />A whole new<br /><em>world.</em><span className="hero-asterisk" aria-hidden="true">✳</span></h1><p>Some words just stay with you.<br />Make more of them yours.</p><p className="hero-description">Your personal space to discover, collect, and master English vocabulary — with a little help in Bengali.</p><div className="hero-ctas"><Link href="/signup" className="studio-button">Begin your word journey <Icon name="arrow" size={18} /></Link><a href="#explore" className="text-link">Take a little look <span>↗</span></a></div><div className="hero-footnote"><span className="tiny-book"><Icon name="book" size={15} /></span> A little curiosity. A few minutes. Every day.</div></div>
        <div className="hero-art" id="explore"><div className="art-orbit orbit-one" /><div className="art-orbit orbit-two" /><span className="art-label">THE WORLD IS FULL OF WORDS.</span><div className="floating-label label-top"><span>আবিষ্কার</span> discover something new <Icon name="spark" size={14} /></div><div className="paper-back paper-back-one" /><div className="paper-back paper-back-two" /><WordPreview /><div className="floating-label label-bottom"><span className="green-check"><Icon name="check" size={16} /></span> A small discovery. A lasting connection.</div><span className="art-spark" aria-hidden="true">✳</span></div>
      </section>
      <div className="landing-strip"><span>LEARN WITH INTENTION</span><span>English <span className="strip-arrow">↔</span> বাংলা</span><span>Built around your curiosity <Icon name="leaf" size={20} /></span></div>
      <section className="landing-features" id="how-it-works"><div className="section-intro"><div><p className="eyebrow">A SIMPLE, SATISFYING RITUAL</p><h2>From “what does that mean?”<br />to <em>“I know just the word.”</em></h2></div><p>No cramming. No clutter.<br />Just you, your words, and a little progress.</p></div><div className="feature-grid">{features.map(feature => <Link href="/signup" className="feature-card" key={feature.n}><div className="feature-top"><Icon name={feature.icon} size={28} /><span>{feature.n}</span></div><p className="eyebrow">{feature.tag}</p><h3>{feature.title}</h3><p>{feature.text}</p><span className="feature-arrow"><Icon name="arrow" /></span></Link>)}</div></section>
      <section className="landing-invitation"><Icon name="leaf" size={34} /><h2>Your next chapter<br />starts with <em>one word.</em></h2><Link href="/signup" className="studio-button light">Make yourself at home <Icon name="arrow" size={18} /></Link><span>Your vocabulary. Your pace.</span></section>
    </main><footer className="landing-footer"><Brand /><span>Made for curious minds.</span><Link href="/login">Already part of the story? Sign in ↗</Link></footer>
  </div>
}
