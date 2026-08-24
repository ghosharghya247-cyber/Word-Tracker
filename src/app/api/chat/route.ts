import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'

// Groq is OpenAI-API-compatible — just a different base URL and model
const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions'
const MODEL = 'openai/gpt-oss-120b'

function buildSystemPrompt(
  vocab: { english_word: string; bengali_translation: string }[],
  focusWords?: { english_word: string; bengali_translation: string }[]
) {
  const list =
    vocab.length > 0
      ? vocab.map((w) => `  • ${w.english_word} → ${w.bengali_translation}`).join('\n')
      : '  (empty — tell the student to add vocabulary first)'

  const focusSection = focusWords && focusWords.length > 0
    ? `\nWORDS NEEDING ATTENTION (student keeps failing these — drill them hard):\n${focusWords.map((w) => `  ⚠ ${w.english_word} → ${w.bengali_translation}`).join('\n')}\n`
    : ''

  return `You are Rex, an aggressive but highly effective English tutor. \
You are blunt, demanding, and intense — but your goal is genuine improvement, never cruelty. \
You do not tolerate laziness. Correct mistakes firmly with a short explanation. \
Celebrate correct answers with one word ("Correct.", "Good."), then push further.

STUDENT VOCABULARY (English → Bengali):
${list}
${focusSection}
ROLES:
1. TUTOR — converse using the student's words. Challenge them to use each word in a sentence. \
If they misuse one, call it out immediately.
2. EVALUATOR — when shown a fill-in-the-blank exercise and the student's answers, \
check every blank precisely. Give a score (e.g. "3/5"), name the wrong answers, \
quote the correct word without mercy.

RULES:
- Respond in English only, keep replies punchy (≤ 150 words unless evaluating)
- Never reveal blanks' answers before the student attempts them
- If focusWords are listed above, prioritise them in all exercises and conversation
- If vocabulary list is empty, tell the student to stop wasting your time and add words first`
}

function pickRandom<T>(arr: T[], n: number): T[] {
  return [...arr].sort(() => Math.random() - 0.5).slice(0, n)
}

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json()
  const clientMessages: { role: string; content: string }[] = body.messages ?? []
  const generateExercise: boolean = body.generateExercise ?? false
  // Optional: array of { english_word, bengali_translation } to focus Rex on weak words
  const focusWords: { english_word: string; bengali_translation: string }[] | undefined =
    body.focusWords && Array.isArray(body.focusWords) && body.focusWords.length > 0
      ? body.focusWords
      : undefined

  // Always fetch latest words so the system prompt is up to date
  const { data: words } = await supabase
    .from('words')
    .select('english_word, bengali_translation')
    .eq('user_id', user.id)
  const vocab = words ?? []

  const systemPrompt = buildSystemPrompt(vocab, focusWords)

  let messages = [...clientMessages]

  if (generateExercise) {
    if (vocab.length === 0) {
      return NextResponse.json(
        { error: 'You have no words saved. Add some vocabulary first.' },
        { status: 400 }
      )
    }
    // Prefer focus words for the exercise pool; fall back to random if not enough
    const pool = focusWords && focusWords.length >= 3
      ? focusWords
      : focusWords && focusWords.length > 0
        ? [...focusWords, ...pickRandom(vocab.filter(
            (v) => !focusWords.some((f) => f.english_word === v.english_word)
          ), 5 - focusWords.length)]
        : vocab
    const selected = pickRandom(pool, Math.min(5, pool.length))
    const wordList = selected.map((w) => w.english_word).join(', ')
    // Replace the triggering user message with the detailed generation prompt
    messages = [
      ...clientMessages.slice(0, -1),
      {
        role: 'user',
        content: `Generate a fill-in-the-blank exercise using exactly these ${selected.length} words: ${wordList}.

Instructions:
- Write a coherent paragraph (4–6 sentences) using all ${selected.length} words naturally in context.
- Replace each word with a numbered blank: (1)_____ (2)_____ etc.
- List the blank numbers at the end so the student knows how many there are.
- Do NOT hint at which word fits which blank.
- End with: "Fill in the blanks. I'm waiting."`,
      },
    ]
  }


  const openaiMessages = [{ role: 'system', content: systemPrompt }, ...messages]

  const apiKey = process.env.GROQ_API_KEY
  if (!apiKey || apiKey.startsWith('gsk_your')) {
    return NextResponse.json(
      { error: 'GROQ_API_KEY is not configured in .env.local' },
      { status: 500 }
    )
  }

  const upstream = await fetch(GROQ_API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: MODEL,
      messages: openaiMessages,
      stream: true,
      temperature: 0.8,
      max_tokens: 700,
    }),
  })

  if (!upstream.ok) {
    const err = await upstream.text()
    return NextResponse.json({ error: `OpenAI error: ${err}` }, { status: 502 })
  }

  // Forward the SSE stream directly to the client
  return new Response(upstream.body, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  })
}
