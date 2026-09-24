import Icon from './Icon'
export default function StudyHeading({ mode, weak = false }: { mode: 'cards' | 'chat'; weak?: boolean }) {
  return <div className={`study-heading ${mode === 'chat' ? 'chat-heading' : ''}`}><div><p className="eyebrow">{weak ? 'A LITTLE EXTRA ATTENTION' : mode === 'cards' ? 'SLOW DOWN. LET IT SINK IN.' : 'A CONVERSATION WORTH HAVING'}</p><h1>{mode === 'cards' ? <>Make it <em>second nature.</em></> : <>Find the words. <em>Find your voice.</em></>}</h1><p>{weak ? 'Give your trickiest words a fresh start.' : mode === 'cards' ? 'One card, one connection, one step closer.' : 'A little practice with Rex goes a long way.'}</p></div><span className="study-heading-icon"><Icon name={mode} size={27} /></span></div>
}
