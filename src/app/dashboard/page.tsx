import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/utils/supabase/server'
import Icon from '@/components/Icon'
import WordPreview from '@/components/WordPreview'
import AddWordForm from '@/components/AddWordForm'
import DailyDiscovery from '@/components/DailyDiscovery'
import NeedsAttention from '@/components/NeedsAttention'
import { deriveMastery, isWeakWord, weakScore } from '@/types/word'
import { calculateStreaks } from '@/lib/progressStats'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: words } = await supabase
    .from('words')
    .select('id, english_word, bengali_translation, next_review_date, review_interval, review_count, correct_count')
    .eq('user_id', user.id)

  const safeWords = words ?? []
  const totalCount = safeWords.length
  const now = new Date().toISOString()
  const dueCount = safeWords.filter((w) => w.next_review_date <= now).length

  // Derive mastery stats from real review data — never fabricated
  const masteredCount = safeWords.filter(
    (w) => deriveMastery({ review_count: w.review_count ?? 0, correct_count: w.correct_count ?? 0, review_interval: w.review_interval }) === 'mastered'
  ).length
  const learningCount = safeWords.filter(
    (w) => deriveMastery({ review_count: w.review_count ?? 0, correct_count: w.correct_count ?? 0, review_interval: w.review_interval }) === 'learning'
  ).length

  const masteryPercentage = totalCount > 0 ? Math.round((masteredCount / totalCount) * 100) : 0

  // Centralized User Learning State Derivation
  type UserLearningState = 'BRAND_NEW' | 'DUE_REVIEWS' | 'ALL_CAUGHT_UP' | 'ALL_MASTERED'

  let userState: UserLearningState = 'BRAND_NEW'
  if (totalCount === 0) {
    userState = 'BRAND_NEW'
  } else if (dueCount > 0) {
    userState = 'DUE_REVIEWS'
  } else if (masteredCount === totalCount && totalCount > 0) {
    userState = 'ALL_MASTERED'
  } else {
    userState = 'ALL_CAUGHT_UP'
  }

  // Fetch review dates for real streak calculation
  const { data: reviewDatesRaw } = await supabase
    .from('word_reviews')
    .select('reviewed_at')
    .eq('user_id', user.id)
    .order('reviewed_at', { ascending: true })

  const reviewDates = (reviewDatesRaw ?? []).map((r) => r.reviewed_at)
  const { current: currentStreak } = calculateStreaks(reviewDates)

  // Weak words: sorted by weakness score, capped at 5 for the dashboard section
  const weakWords = safeWords
    .map((w) => ({ ...w, review_count: w.review_count ?? 0, correct_count: w.correct_count ?? 0 }))
    .filter(isWeakWord)
    .sort((a, b) => weakScore(b) - weakScore(a))
    .slice(0, 5)

  const username = user.email?.split('@')[0] ?? 'there'

  const heroCopy = {
    BRAND_NEW: { title: 'Great things begin with a single word.', text: 'Start your collection. We’ll help you turn new discoveries into lasting knowledge.', action: 'Add your first word', href: '#add-word-section' },
    DUE_REVIEWS: { title: 'A little practice. A lasting impression.', text: `${dueCount} ${dueCount === 1 ? 'word is' : 'words are'} ready for another look. Give your memory a little moment to shine.`, action: 'Start today’s review', href: '/flashcards' },
    ALL_CAUGHT_UP: { title: 'A little pause. A new possibility.', text: 'You’re all caught up on reviews. Follow your curiosity and find your next favorite word.', action: 'Discover something new', href: '#daily-discovery' },
    ALL_MASTERED: { title: 'Look at how far you’ve grown.', text: `All ${totalCount} words mastered. A whole new chapter is waiting to be discovered.`, action: 'Grow your collection', href: '#add-word-section' },
  }[userState]

  return (
    <main className="dashboard-content">
      <div className="dashboard-heading animate-slide-up"><div><p className="eyebrow">YOUR DAILY DOSE OF DISCOVERY</p><h1>A little wiser, <em>every day.</em></h1><p>Welcome back, <strong>{username}</strong>. Make a little room for something new.</p></div><span className="streak-pill"><Icon name="sun" size={18} /> {currentStreak} day streak</span></div>
      <section className="dashboard-hero-grid">
        <div className="review-hero animate-slide-up"><div className="review-hero-copy"><span className="hero-status"><span className="live-dot" /> {dueCount > 0 ? 'YOUR NEXT LITTLE STEP' : 'LET CURIOSITY LEAD'}</span><h2>{heroCopy.title}</h2><p>{heroCopy.text}</p><Link href={heroCopy.href} id="primary-review-cta" className="studio-button light">{heroCopy.action}<Icon name="arrow" size={18} /></Link><span className="review-footnote"><Icon name="clock" size={13} /> A few quiet minutes, just for you.</span></div><div className="review-art" aria-hidden="true"><div className="review-art-ring" /><div className="mini-card card-under">অগ্রগতি</div><div className="mini-card card-over"><Icon name="leaf" size={24} /><span>grow.</span><small>one word at a time</small><div className="mini-card-rule" /></div><span className="review-art-star">✳</span></div></div>
        <Link href="/progress" className="mastery-card animate-slide-up stagger-1"><div className="panel-label">THE BIGGER PICTURE <Icon name="arrow" size={17} /></div><div className="mastery-ring" style={{ '--mastery': `${masteryPercentage}%` } as React.CSSProperties}><div><strong>{masteryPercentage}<span>%</span></strong><small>mastered</small></div></div><h3>Little by little, it adds up.</h3><p>{masteredCount} of {totalCount} words feel like second nature.</p><span className="text-link">Explore your progress ↗</span></Link>
      </section>
      <section className="stats-strip" aria-label="Your vocabulary statistics">{[
        { label: 'Words collected', value: totalCount, icon: 'book' as const, href: '/my-words', note: 'Your growing collection' },
        { label: 'Ready to review', value: dueCount, icon: 'cards' as const, href: '/flashcards', note: 'A fresh chance to remember' },
        { label: 'In the making', value: learningCount, icon: 'leaf' as const, href: '/my-words', note: 'Getting a little more familiar' },
        { label: 'Words mastered', value: masteredCount, icon: 'spark' as const, href: '/progress', note: 'Yours to keep' },
      ].map(stat => <Link href={stat.href} className="stat-item" key={stat.label}><div className="stat-top"><span>{stat.label}</span><Icon name={stat.icon} size={18} /></div><strong>{stat.value.toLocaleString()}</strong><span className="stat-note">{stat.note}</span></Link>)}</section>
      <div className="dashboard-main-grid"><div className="dashboard-main-column"><section id="add-word-section" className="add-word-panel"><AddWordForm /></section><DailyDiscovery /><NeedsAttention weakWords={weakWords} /></div><aside className="dashboard-side-column"><div className="section-heading"><span className="eyebrow">A MOMENT OF CURIOSITY</span><Icon name="spark" size={16} /></div><WordPreview compact /><Link href="/practice" className="rex-invitation"><div className="rex-icon"><Icon name="chat" size={23} /><span /></div><span className="eyebrow">MEET YOUR PRACTICE PARTNER</span><h3>Words are better<br /><em>in conversation.</em></h3><p>Try them out with Rex, your AI vocabulary tutor.</p><span className="text-link">Let’s talk <Icon name="arrow" size={16} /></span></Link></aside></div>
      <div className="dashboard-signoff"><span /> One word today. A world tomorrow. <Icon name="leaf" size={15} /><span /></div>
    </main>
  )
}
