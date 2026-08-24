'use client'

import { useState, useRef, useEffect, useCallback } from 'react'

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
    <div className="space-y-0.5 leading-relaxed font-serif text-[15px]">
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
                return <strong key={pi} className="font-bold text-ink-900">{part.slice(2, -2)}</strong>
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
  const bottomRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const abortRef = useRef<AbortController | null>(null)

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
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
    [isLoading, messages]
  )

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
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
  }

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      {/* ── Generate Exercise button bar ── */}
      <div className="flex-shrink-0 border-b px-4 py-2.5"
        style={{ borderColor: 'var(--border-warm)', background: 'rgba(255,252,245,0.7)' }}>
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
          <p className="text-xs" style={{ color: 'var(--ink-muted)' }}>
            {wordCount > 0
              ? `Rex has access to your ${wordCount} saved ${wordCount === 1 ? 'word' : 'words'}.`
              : '⚠️ No vocabulary saved yet — add words on the Dashboard first.'}
          </p>
          <button
            onClick={handleGenerateExercise}
            disabled={isLoading || wordCount === 0}
            className="inline-flex flex-shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-parchment-50 shadow-warm-sm transition-all duration-200 hover:shadow-warm hover:-translate-y-0.5 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:translate-y-0"
            style={{ background: 'linear-gradient(135deg, #8b2b2b, #5c1c1c)' }}
          >
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
            Generate Exercise
          </button>
        </div>
      </div>

      {/* ── Messages area ── */}
      <div className="flex-1 overflow-y-auto px-4 py-6">
        <div className="mx-auto max-w-3xl space-y-4">
          {messages.map((msg, i) => (
            <div
              key={i}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-fade-in`}
            >
              {msg.role === 'assistant' && (
                <div className="mr-2.5 mt-0.5 flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold text-white shadow-sm"
                  style={{ background: 'linear-gradient(135deg, #8b2b2b, #5c1c1c)' }}>
                  R
                </div>
              )}
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm shadow-warm-sm ${
                  msg.role === 'user'
                    ? 'rounded-tr-sm text-white'
                    : 'rounded-tl-sm border'
                }`}
                style={
                  msg.role === 'user'
                    ? { background: 'linear-gradient(135deg, #6a4b22, #3d2b22)' }
                    : { borderColor: 'var(--border-warm)', background: 'rgba(255,252,245,0.85)', color: 'var(--ink-primary)' }
                }
              >
                {msg.role === 'assistant' && msg.isStreaming && !msg.content ? (
                  <TypingDots />
                ) : (
                  <MsgContent text={msg.content} />
                )}
                {msg.isStreaming && msg.content && (
                  <span className="ml-0.5 inline-block h-3.5 w-0.5 animate-pulse rounded-full bg-amber-500" />
                )}
              </div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* ── Input bar ── */}
      <div className="flex-shrink-0 border-t px-4 py-3"
        style={{ borderColor: 'var(--border-warm)', background: 'rgba(253,248,240,0.85)' }}>
        <div className="mx-auto flex max-w-3xl items-end gap-3">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => { setInput(e.target.value); resizeTextarea() }}
            onKeyDown={handleKeyDown}
            placeholder="Type your answer or question… (Enter to send, Shift+Enter for newline)"
            rows={1}
            disabled={isLoading}
            className="flex-1 resize-none rounded-xl border px-4 py-2.5 text-sm transition-all focus:outline-none focus:ring-2 disabled:opacity-50"
            style={{
              maxHeight: '120px',
              borderColor: 'var(--border-warm)',
              background: 'var(--parchment)',
              color: 'var(--ink-primary)',
              '--tw-ring-color': 'rgba(176,124,58,0.3)',
            } as React.CSSProperties}
          />

          {isLoading ? (
            <button
              onClick={handleStop}
              className="flex-shrink-0 rounded-xl border px-4 py-2.5 text-xs font-semibold text-white transition-colors"
              style={{ background: 'linear-gradient(135deg, #8b2b2b, #5c1c1c)' }}
            >
              Stop
            </button>
          ) : (
            <button
              onClick={() => { const t = input.trim(); if (t) sendMessage(t) }}
              disabled={!input.trim()}
              className="flex-shrink-0 rounded-xl px-4 py-2.5 text-xs font-semibold text-parchment-50 shadow-warm-sm transition-all hover:shadow-warm hover:-translate-y-0.5 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:translate-y-0"
              style={{ background: 'linear-gradient(135deg, #6a4b22, #3d2b22)' }}
            >
              Send
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
