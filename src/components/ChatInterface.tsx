'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import Link from 'next/link'
import Icon from './Icon'

interface Message {
  role: 'user' | 'assistant'
  content: string
  isStreaming?: boolean
}

interface FocusWord {
  english_word: string
  bengali_translation: string
}

const DEFAULT_WELCOME: Message = {
  role: 'assistant',
  content: `I'm Rex — your English tutor. No hand-holding here.\n\nI have your vocabulary list. Ask me something useful, or hit **Generate Exercise** and I'll test what you actually know.\n\nWell? What are you waiting for?`,
}

function makeWeakWordWelcome(words: FocusWord[]): Message {
  const list = words.map((w) => `**${w.english_word}**`).join(', ')
  return {
    role: 'assistant',
    content: `Right. We're going to fix your weak spots today.\n\nYou keep getting these wrong: ${list}.\n\nWe're drilling these until you stop embarrassing yourself. Ready? Use one of those words in a sentence. Now.`,
  }
}

// ─── Simple inline renderer (bold, numbered blanks, line breaks) ───────────────
function MsgContent({ text }: { text: string }) {
  const lines = text.split('\n')
  return (
    <div className="rex-message-content">
      {lines.map((line, li) => {
        if (!line) return <div key={li} className="h-1" />
        // split on (N)_____ patterns and **bold**
        const parts = line.split(/(\(\d+\)_{3,}|_{5,}|\*\*[^*]+\*\*)/g)
        return (
          <p key={li}>
            {parts.map((part, pi) => {
              if (/^\(\d+\)_{3,}$/.test(part) || /^_{5,}$/.test(part)) {
                return (
                  <span
                    key={pi}
                    className="mx-1 inline-block rounded border-b-2 border-dashed border-amber-600/60 bg-amber-50/60 px-2 font-mono text-sm text-amber-900"
                  >
                    {part}
                  </span>
                )
              }
              if (/^\*\*[^*]+\*\*$/.test(part)) {
                return <strong key={pi} className="font-semibold">{part.slice(2, -2)}</strong>
              }
              return <span key={pi}>{part}</span>
            })}
          </p>
        )
      })}
    </div>
  )
}

// ─── Typing indicator ──────────────────────────────────────────────────────────
function TypingDots() {
  return (
    <div className="flex items-center gap-1 px-1 py-0.5">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="h-1.5 w-1.5 rounded-full bg-ink-400 animate-bounce"
          style={{ animationDelay: `${i * 0.15}s` }}
        />
      ))}
    </div>
  )
}

// ─── Main component ────────────────────────────────────────────────────────────
export default function ChatInterface({
  wordCount,
  focusWords,
}: {
  wordCount: number
  focusWords?: FocusWord[]
}) {
  const hasFocus = focusWords && focusWords.length > 0
  const welcome = hasFocus ? makeWeakWordWelcome(focusWords!) : DEFAULT_WELCOME

  const [messages, setMessages] = useState<Message[]>([welcome])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const messagesRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const abortRef = useRef<AbortController | null>(null)

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    const container = messagesRef.current
    if (container) container.scrollTo({ top: container.scrollHeight, behavior: 'auto' })
  }, [messages])

  // Auto-resize textarea
  function resizeTextarea() {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = Math.min(el.scrollHeight, 120) + 'px'
  }

  const sendMessage = useCallback(
    async (userContent: string, generateExercise = false) => {
      if (isLoading) return

      const userMsg: Message = { role: 'user', content: userContent }
      const placeholderMsg: Message = { role: 'assistant', content: '', isStreaming: true }

      setMessages((prev) => [...prev, userMsg, placeholderMsg])
      setIsLoading(true)
      setInput('')
      if (textareaRef.current) textareaRef.current.style.height = 'auto'

      const history = [...messages, userMsg].map(({ role, content }) => ({ role, content }))

      const controller = new AbortController()
      abortRef.current = controller

      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            messages: history,
            generateExercise,
            ...(hasFocus ? { focusWords } : {}),
          }),
        })

        if (!res.ok) {
          const data = await res.json().catch(() => ({ error: 'Unknown error' }))
          setMessages((prev) => {
            const updated = [...prev]
            updated[updated.length - 1] = {
              role: 'assistant',
              content: `⚠️ ${data.error ?? 'Something went wrong.'}`,
            }
            return updated
          })
          return
        }

        const reader = res.body!.getReader()
        const decoder = new TextDecoder()
        let buffer = ''
        let fullContent = ''

        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          buffer += decoder.decode(value, { stream: true })
          const lines = buffer.split('\n')
          buffer = lines.pop() ?? ''

          for (const line of lines) {
            if (!line.startsWith('data: ')) continue
            const data = line.slice(6).trim()
            if (data === '[DONE]') continue
            try {
              const parsed = JSON.parse(data)
              const delta: string = parsed.choices?.[0]?.delta?.content ?? ''
              if (delta) {
                fullContent += delta
                setMessages((prev) => {
                  const updated = [...prev]
                  updated[updated.length - 1] = {
                    role: 'assistant',
                    content: fullContent,
                    isStreaming: true,
                  }
                  return updated
                })
              }
            } catch {
              // ignore partial chunk
            }
          }
        }

        setMessages((prev) => {
          const updated = [...prev]
          updated[updated.length - 1] = { role: 'assistant', content: fullContent }
          return updated
        })
      } catch (err: unknown) {
        if ((err as Error)?.name !== 'AbortError') {
          setMessages((prev) => {
            const updated = [...prev]
            updated[updated.length - 1] = {
              role: 'assistant',
              content: '⚠️ Network error. Check your connection.',
            }
            return updated
          })
        }
      } finally {
        setIsLoading(false)
        abortRef.current = null
        textareaRef.current?.focus()
      }
    },
    [isLoading, messages, hasFocus, focusWords]
  )

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      const trimmed = input.trim()
      if (trimmed && !isLoading) sendMessage(trimmed)
    }
  }

  function handleGenerateExercise() {
    if (isLoading) return
    if (wordCount === 0) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: "You don't have any words yet. Go add some vocabulary and come back. Don't waste my time.",
        },
      ])
      return
    }
    sendMessage('Generate a fill-in-the-blank exercise with my vocabulary words.', true)
  }

  function handleStop() {
    abortRef.current?.abort()
    setMessages(prev => prev.map(msg => msg.isStreaming ? { ...msg, isStreaming: false, content: msg.content || 'Response stopped. Send a message to continue.' } : msg))
  }

  return (
    <section className="rex-studio" aria-label="Practice with Rex">
      <header className="rex-toolbar">
        <div className="rex-partner">
          <span className="rex-avatar"><Icon name="chat" size={22} /></span>
          <div><h2>Rex <span>Your practice partner</span></h2>
            <p>{wordCount > 0 ? `${wordCount} saved ${wordCount === 1 ? 'word' : 'words'} to put into practice` : 'Add a few words to start practicing.'}</p>
          </div>
        </div>
        <button onClick={handleGenerateExercise} disabled={isLoading || wordCount === 0} className="studio-button small">
          <Icon name="spark" size={18} /> Generate Exercise
        </button>
      </header>
      {hasFocus && <div className="rex-focus"><span className="eyebrow">TODAY’S FOCUS</span>{focusWords.map(word => <span key={word.english_word}>{word.english_word}</span>)}</div>}
      {wordCount === 0 && <div className="rex-empty"><Link className="text-link" href="/dashboard#add-word-section">Add vocabulary <Icon name="arrow" size={16} /></Link></div>}
      <div ref={messagesRef} className="rex-messages" role="log" aria-label="Conversation with Rex" aria-live="polite" aria-relevant="additions text">
        {messages.map((msg, i) => (
          <div key={i} className={`rex-message ${msg.role === 'user' ? 'from-user' : 'from-rex'}`}>
            {msg.role === 'assistant' && <span className="rex-avatar" aria-hidden="true">R</span>}
            <div className="rex-bubble">
              <span className="rex-message-author">{msg.role === 'assistant' ? 'Rex' : 'You'}</span>
              {msg.role === 'assistant' && msg.isStreaming && !msg.content ? <TypingDots /> : <MsgContent text={msg.content} />}
            </div>
          </div>
        ))}
      </div>
      <div className="rex-composer">
        <label htmlFor="rex-message" className="eyebrow">YOUR TURN</label>
        <div className="rex-input-row">
          <textarea id="rex-message" aria-label="Message to Rex" ref={textareaRef} value={input}
            onChange={e => { setInput(e.target.value); resizeTextarea() }} onKeyDown={handleKeyDown}
            placeholder="Try a sentence, or ask Rex a question…" rows={2} disabled={isLoading} />
          {isLoading ? <button onClick={handleStop} className="studio-button small rex-stop">Stop</button> :
            <button onClick={() => { const text = input.trim(); if (text) sendMessage(text) }} disabled={!input.trim()} className="studio-button small">Send <Icon name="arrow" size={17} /></button>}
        </div>
        <p className="rex-input-hint">Enter to send · Shift + Enter for a new line</p>
      </div>
    </section>
  )
}
