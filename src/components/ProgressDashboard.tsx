'use client'

import { useState } from 'react'
import Link from 'next/link'
import Icon, { type IconName } from './Icon'
import { deriveMastery, type Word, type MasteryLevel } from '@/types/word'
import { masteryDistribution, difficultWords, type DayBar } from '@/lib/progressStats'

export type ProgressWord = Pick<Word, 'id' | 'english_word' | 'bengali_translation' | 'review_count' | 'correct_count' | 'review_interval'>
const levels: { key: MasteryLevel; label: string; color: string; description: string }[] = [
  { key: 'new', label: 'New', color: '#b7bea7', description: 'Fresh discoveries, ready for a first review.' },
  { key: 'learning', label: 'Learning', color: '#c78359', description: 'A little repetition will help these words settle in.' },
  { key: 'familiar', label: 'Familiar', color: '#829464', description: 'Getting comfortable. Keep the connection strong.' },
  { key: 'mastered', label: 'Mastered', color: '#234c3e', description: 'Words that are becoming second nature.' },
]

function ActivityChart({ bars, title, unit, range, warm = false }: { bars: DayBar[]; title: string; unit: string; range: number; warm?: boolean }) {
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const visible = bars.slice(-range)
  const selected = visible.find(bar => bar.date === selectedDate) ?? visible[visible.length - 1]
  const max = Math.max(...visible.map(bar => bar.count), 1)
  const total = visible.reduce((sum, bar) => sum + bar.count, 0)
  return <section className={`progress-panel activity-panel ${warm ? 'warm-chart' : ''}`}>
    <div className="progress-panel-heading"><div><p className="eyebrow">THE LAST {range} DAYS · UTC</p><h2>{title}</h2></div><Icon name={warm ? 'cards' : 'leaf'} size={24} /></div>
    <div className="chart-total"><strong>{total}</strong><span>{unit}</span></div>
    <p className="chart-selection" aria-live="polite">{selected ? <><strong>{selected.shortLabel}</strong> · {selected.count} {unit}</> : 'No activity yet'}</p>
    <div className="activity-chart-scroll" tabIndex={0} role="group" aria-label={`${title} chart. Scroll horizontally to explore dates.`}>
      <div className={`activity-chart ${range === 30 ? 'expanded-chart' : ''}`}>
        {visible.map(bar => <button key={bar.date} type="button" aria-pressed={selected?.date === bar.date}
          aria-label={`${bar.date}: ${bar.count} ${unit}`} onClick={() => setSelectedDate(bar.date)}
          className="activity-day"><span className="activity-bar" style={{ height: `${Math.max(bar.count / max * 100, 3)}%` }} /><span className="activity-date">{bar.shortLabel}</span></button>)}
      </div>
    </div>
    <p className="progress-help">{total === 0 ? `No ${unit} in this period. ` : ''}Select a day to explore.{range === 30 ? ' Scroll to see all 30 days.' : ''}</p>
  </section>
}

export default function ProgressDashboard({ words, vocabBars, activityBars, currentStreak, longestStreak }: {
  words: ProgressWord[]; vocabBars: DayBar[]; activityBars: DayBar[]; currentStreak: number; longestStreak: number
}) {
  const [range, setRange] = useState(7)
  const [level, setLevel] = useState<MasteryLevel | 'all'>('all')
  const [sort, setSort] = useState('misses')
  const dist = masteryDistribution(words)
  const totalReviews = words.reduce((sum, word) => sum + word.review_count, 0)
  const correct = words.reduce((sum, word) => sum + word.correct_count, 0)
  const accuracy = totalReviews ? Math.round(correct / totalReviews * 100) : null
  const filtered = level === 'all' ? words : words.filter(word => deriveMastery(word) === level)
  const hardWords = difficultWords(words).sort((a, b) => sort === 'name' ? a.english_word.localeCompare(b.english_word) : b.forgot_count - a.forgot_count || b.review_count - a.review_count)
  const stats: { label: string; value: string | number; note: string; icon: IconName; href: string; level?: MasteryLevel | 'all' }[] = [
    { label: 'Words collected', value: words.length, note: 'Explore your collection', icon: 'book', href: '#mastery', level: 'all' },
    { label: 'Words mastered', value: dist.mastered, note: 'See your strongest words', icon: 'spark', href: '#mastery', level: 'mastered' },
    { label: 'Currently learning', value: dist.learning + dist.familiar, note: `${dist.learning} learning · ${dist.familiar} familiar`, icon: 'leaf', href: '/flashcards' },
    { label: 'Reviews done', value: totalReviews, note: 'Explore your daily activity', icon: 'cards', href: '#activity' },
    { label: 'Accuracy', value: accuracy === null ? '—' : `${accuracy}%`, note: totalReviews ? `${correct} correct answers` : 'Complete a review to begin', icon: 'chart', href: '#difficult-words' },
    { label: 'Current streak', value: `${currentStreak} ${currentStreak === 1 ? 'day' : 'days'}`, note: `Personal best: ${longestStreak} ${longestStreak === 1 ? 'day' : 'days'}`, icon: 'sun', href: '#activity' },
  ]
  return <main className="progress-content">
    <div className="page-heading progress-heading"><div><p className="eyebrow">YOUR PROGRESS, ONE WORD AT A TIME</p><h1>Your effort. <em>Your growth.</em></h1><p>Every little moment of learning, all in one place.</p></div><Link href="/flashcards" className="studio-button small">Keep practicing <Icon name="arrow" size={18} /></Link></div>
    <div className="progress-stats">{stats.map(stat => <a key={stat.label} href={stat.href} className="progress-stat" onClick={() => { if (stat.level) setLevel(stat.level) }}><span><Icon name={stat.icon} size={21} /><Icon name="arrow" size={16} /></span><strong>{stat.value}</strong><span>{stat.label}</span><small>{stat.note}</small></a>)}</div>
    <section id="activity" className="progress-activity">
      <div className="progress-section-heading"><div><p className="eyebrow">LITTLE HABITS, LASTING CHANGE</p><h2>Your learning rhythm</h2></div><div className="period-switch" role="group" aria-label="Chart time period">{[7, 30].map(days => <button key={days} aria-pressed={range === days} onClick={() => setRange(days)}>{days} days</button>)}</div></div>
      <div className="progress-chart-grid"><ActivityChart bars={vocabBars} title="Vocabulary growth" unit="words added" range={range} /><ActivityChart bars={activityBars} title="Review activity" unit="reviews" range={range} warm /></div>
    </section>
    <section id="mastery" className="progress-panel">
      <div className="progress-panel-heading"><div><p className="eyebrow">WATCH YOUR WORDS TAKE ROOT</p><h2>Mastery distribution</h2><p>Select a stage to explore the words within it.</p></div><Icon name="leaf" size={24} /></div>
      <div className="mastery-distribution" aria-label="Mastery distribution">{levels.map(item => dist[item.key] > 0 && <button key={item.key} style={{ flex: dist[item.key], background: item.color }} aria-label={`${item.label}: ${dist[item.key]} words`} aria-pressed={level === item.key} onClick={() => setLevel(item.key)} />)}</div>
      <div className="mastery-filters" role="group" aria-label="Filter words by mastery"><button aria-pressed={level === 'all'} onClick={() => setLevel('all')}>All words <strong>{words.length}</strong></button>{levels.map(item => <button key={item.key} aria-pressed={level === item.key} onClick={() => setLevel(item.key)}><span className="mastery-swatch" style={{ background: item.color }} />{item.label}<strong>{dist[item.key]}</strong></button>)}</div>
      <p className="progress-help" aria-live="polite">{level === 'all' ? `${filtered.length} words in your collection.` : `${filtered.length} ${level} words. ${levels.find(item => item.key === level)?.description}`}</p>
      {filtered.length > 0 ? <div className="mastery-word-list">{filtered.map(word => <Link key={word.id} href={`/my-words#${word.id}`}><span><strong>{word.english_word}</strong><small>{word.bengali_translation}</small></span><span className="mastery-word-level">{deriveMastery(word)}</span><Icon name="arrow" size={16} /></Link>)}</div> : <div className="progress-empty"><p>{words.length ? 'No words at this stage yet. Keep practicing to see your progress.' : 'Your next chapter starts with a single word.'}</p><Link className="text-link" href={words.length ? '/flashcards' : '/dashboard#add-word-section'}>{words.length ? 'Practice your words' : 'Add your first word'}<Icon name="arrow" size={17} /></Link></div>}
    </section>
    <section id="difficult-words" className="progress-panel">
      <div className="progress-panel-heading"><div><p className="eyebrow">A LITTLE EXTRA ATTENTION</p><h2>Most difficult words</h2><p>Open a word to take another look.</p></div>{hardWords.length > 0 && <label className="progress-sort">Sort by<select value={sort} onChange={event => setSort(event.target.value)}><option value="misses">Most missed</option><option value="name">Word A–Z</option></select></label>}</div>
      {hardWords.length ? <div className="difficult-word-list">{hardWords.map(word => <Link key={word.id} href={`/my-words#${word.id}`}><span><strong>{word.english_word}</strong><small>{word.bengali_translation}</small></span><span className="difficult-word-score"><strong>{word.forgot_count} {word.forgot_count === 1 ? 'miss' : 'misses'}</strong><small>{word.correct_count}/{word.review_count} correct</small></span><Icon name="arrow" size={18} /></Link>)}</div> : <div className="progress-empty"><Icon name="spark" size={28} /><p>No difficult words yet.</p><small>Words appear here after at least two reviews and one miss.</small></div>}
    </section>
  </main>
}
