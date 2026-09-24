'use client'

import { useState } from 'react'
import Icon from './Icon'

const samples = [
  { word: 'Serendipity', pronunciation: '/ˌser.ənˈdɪp.ə.ti/', bengali: 'সৌভাগ্যক্রমে আবিষ্কার', meaning: 'The quiet magic of finding something beautiful when you weren’t looking for it.', example: 'Finding this little bookshop was pure serendipity.', type: 'noun' },
  { word: 'Resilience', pronunciation: '/rɪˈzɪl.i.əns/', bengali: 'ঘুরে দাঁড়ানোর ক্ষমতা', meaning: 'The strength to find your feet again, even after life takes an unexpected turn.', example: 'Her resilience helped her begin again.', type: 'noun' },
  { word: 'Wanderlust', pronunciation: '/ˈwɒn.də.lʌst/', bengali: 'ভ্রমণের তীব্র আকাঙ্ক্ষা', meaning: 'A restless curiosity for the places and possibilities beyond the familiar.', example: 'The old atlas filled him with wanderlust.', type: 'noun' },
]

export default function WordPreview({ compact = false }: { compact?: boolean }) {
  const [index, setIndex] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const word = samples[index]
  return <div className={`word-preview ${compact ? 'compact' : ''}`}>
    <div className="preview-topline"><span><Icon name="spark" size={14} /> A WORD TO WONDER AT</span><span>0{index + 1} / 03</span></div>
    <div className="preview-word" key={index}>
      <span className="word-type">{word.type}</span><h2>{word.word}<span>.</span></h2><p className="pronunciation">{word.pronunciation}</p>
      <p className="word-meaning">{word.meaning}</p>
      <button className={`translation-reveal ${revealed ? 'revealed' : ''}`} onClick={() => setRevealed(!revealed)} aria-expanded={revealed}><span>{revealed ? word.bengali : 'Reveal Bengali meaning'}</span><Icon name={revealed ? 'check' : 'arrow'} size={17} /></button>
      <p className="word-example">“{word.example}”</p>
    </div>
    <div className="preview-footer"><div className="preview-dots">{samples.map((sample, i) => <button key={sample.word} onClick={() => { setIndex(i); setRevealed(false) }} aria-label={`Explore ${sample.word}`} aria-pressed={i === index} />)}</div><button onClick={() => { setIndex((index + 1) % samples.length); setRevealed(false) }}>Next word <Icon name="arrow" size={16} /></button></div>
  </div>
}
