'use client'

import { useDeferredValue, useMemo, useState } from 'react'
import Link from 'next/link'
import type { Word } from '@/types/word'
import { deriveMastery, reviewAccuracy } from '@/types/word'
import DeleteWordButton from './DeleteWordButton'
import MasteryBadge from './MasteryBadge'
import Icon from './Icon'

const filters = ['all', 'new', 'learning', 'familiar', 'mastered', 'due'] as const
type Filter = typeof filters[number]
function date(value: string) { return new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) }

export default function WordLibrary({ words }: { words: Word[] }) {
  const [query, setQuery] = useState('')
  const search = useDeferredValue(query)
  const [filter, setFilter] = useState<Filter>('all')
  const [sort, setSort] = useState('alphabetical')
  const [view, setView] = useState<'grid' | 'list'>('grid')
  const [now] = useState(() => Date.now())
  const counts = useMemo(() => Object.fromEntries(filters.map(key => [key, words.filter(word => key === 'all' || (key === 'due' ? new Date(word.next_review_date).getTime() <= now : deriveMastery(word) === key)).length])), [words, now])
  const visible = useMemo(() => words.filter(word => {
    const matches = `${word.english_word} ${word.bengali_translation} ${(word.synonyms ?? []).join(' ')} ${(word.antonyms ?? []).join(' ')}`.toLowerCase().includes(search.toLowerCase().trim())
    return matches && (filter === 'all' || (filter === 'due' ? new Date(word.next_review_date).getTime() <= now : deriveMastery(word) === filter))
  }).sort((a, b) => sort === 'newest' ? new Date(b.created_at).getTime() - new Date(a.created_at).getTime() : sort === 'review' ? new Date(a.next_review_date).getTime() - new Date(b.next_review_date).getTime() : a.english_word.localeCompare(b.english_word)), [words, search, filter, sort, now])

  return <main className="library-content">
    <div className="page-heading"><div><p className="eyebrow">COLLECTED WITH CURIOSITY</p><h1>Your words.<br className="mobile-only" /> <em>Your world.</em></h1><p>A personal collection of things worth knowing.</p></div><Link href="/dashboard#add-word-section" className="studio-button"><Icon name="plus" size={17} /> Add a word</Link></div>
    <div className="library-toolbar"><div className="library-search"><Icon name="search" size={19} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Find a word, a meaning, a connection…" aria-label="Search your vocabulary" />{query && <button className="icon-button" onClick={() => setQuery('')} aria-label="Clear search"><Icon name="close" size={16} /></button>}</div><select value={sort} onChange={event => setSort(event.target.value)} aria-label="Sort vocabulary"><option value="alphabetical">Alphabetical A–Z</option><option value="newest">Newest additions</option><option value="review">Next review</option></select><div className="view-switch"><button className={view === 'grid' ? 'active' : ''} onClick={() => setView('grid')} aria-label="Grid view" aria-pressed={view === 'grid'}><Icon name="grid" size={17} /></button><button className={view === 'list' ? 'active' : ''} onClick={() => setView('list')} aria-label="List view" aria-pressed={view === 'list'}><Icon name="book" size={17} /></button></div></div>
    <div className="library-filters" aria-label="Filter vocabulary">{filters.map(key => <button key={key} className={filter === key ? 'active' : ''} onClick={() => setFilter(key)} aria-pressed={filter === key}>{key === 'all' ? 'All words' : key === 'due' ? 'Due now' : key}<span>{counts[key]}</span></button>)}</div>
    <p className="library-result-count" role="status">{visible.length} {visible.length === 1 ? 'word' : 'words'}{query && ` matching “${query}”`} <span>Every word has a story.</span></p>
    {visible.length === 0 ? <div className="library-empty"><span className="empty-icon"><Icon name={words.length ? 'search' : 'book'} size={34} /></span><h2>{words.length ? 'A little too well hidden.' : 'A blank page. Endless possibilities.'}</h2><p>{words.length ? 'Try a different search or make a little room in your filters.' : 'Add your first word and start a collection that grows with you.'}</p>{words.length ? <button className="studio-button" onClick={() => { setQuery(''); setFilter('all') }}>Clear filters <Icon name="arrow" size={17} /></button> : <Link className="studio-button" href="/dashboard#add-word-section">Find your first word <Icon name="arrow" size={17} /></Link>}</div> : <div className={`word-library ${view}`}>{visible.map((word, i) => { const due = new Date(word.next_review_date).getTime() <= now; const accuracy = reviewAccuracy(word); return <article id={word.id} className="library-word-card" key={word.id} style={{ animationDelay: `${Math.min(i * 35, 210)}ms` }}><div className="library-card-top"><MasteryBadge level={deriveMastery(word)} /><DeleteWordButton id={word.id} /></div><div className="library-word-title"><h2>{word.english_word}</h2><p lang="bn">{word.bengali_translation}</p></div><div className="word-relations"><div><span>SIMILAR WORDS</span><p>{word.synonyms?.length ? word.synonyms.join(' · ') : 'No synonyms saved'}</p></div><div><span>OPPOSITES</span><p>{word.antonyms?.length ? word.antonyms.join(' · ') : 'No antonyms saved'}</p></div></div><div className="library-card-bottom"><span><Icon name="clock" size={13} />{due ? <Link href="/flashcards">Ready to review ↗</Link> : `Review ${date(word.next_review_date)}`}</span><details><summary>Details</summary><div className="word-details"><p>Added {date(word.created_at)}</p><p>{word.review_count} reviews · {word.review_interval} day interval</p><p>{accuracy === null ? 'Your first review is waiting.' : `${accuracy}% review accuracy`}</p></div></details></div></article> })}</div>}
  </main>
}
