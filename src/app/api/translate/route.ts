import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'

// ─── Types ───────────────────────────────────────────────────────────────────
interface LLMResult {
  spelling_correct: boolean
  correct_spelling: string
  bengali_translation: string
  synonyms: string[]
  antonyms: string[]
}

// ─── LLM call ────────────────────────────────────────────────────────────────
async function enrichWord(word: string): Promise<LLMResult | null> {
  const systemPrompt =
    'You are a JSON-only API. You MUST respond with a single valid JSON object and absolutely nothing else — no prose, no markdown, no code fences, no explanation.'

  const userPrompt = `Check the English word "${word}".

Return exactly this JSON shape:
{"spelling_correct":true,"correct_spelling":"","bengali_translation":"","synonyms":[],"antonyms":[]}

Rules:
- spelling_correct: true if "${word}" is a real, correctly-spelled English word, false otherwise.
- correct_spelling: the corrected word if misspelled, otherwise empty string "".
- bengali_translation: accurate Bengali (বাংলা) translation if correctly spelled, otherwise "".
- synonyms: array of up to 4 English synonyms if correctly spelled, otherwise [].
- antonyms: array of up to 4 English antonyms if correctly spelled, otherwise [].`

  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'openai/gpt-oss-20b',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.1,
      max_tokens: 300,
    }),
  })

  if (!response.ok) {
    const err = await response.text()
    throw new Error(`Groq API error ${response.status}: ${err}`)
  }

  const data = await response.json()
  const content: string = data.choices?.[0]?.message?.content ?? ''

  // Try to extract the first {...} from the response
  const jsonMatch = content.match(/\{[\s\S]*?\}/)
  if (!jsonMatch) return null

  try {
    const parsed: LLMResult = JSON.parse(jsonMatch[0])
    return parsed
  } catch {
    return null
  }
}

// ─── Fallback: MyMemory free translation (no spell check) ────────────────────
async function translateFallback(word: string): Promise<string> {
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(word)}&langpair=en|bn`
  const res = await fetch(url, { headers: { Accept: 'application/json' } })
  if (!res.ok) throw new Error('Translation fallback failed')
  const data = await res.json()
  const translated: string = data?.responseData?.translatedText ?? ''
  const decoded = translated
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim()
  if (!decoded || decoded.toLowerCase() === word.toLowerCase()) {
    throw new Error('Translation not found')
  }
  return decoded
}

// ─── POST /api/translate ─────────────────────────────────────────────────────
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const english_word: string = (body?.word ?? '').trim()

    if (!english_word) {
      return NextResponse.json({ error: 'Word is required' }, { status: 400 })
    }
    if (english_word.length > 100) {
      return NextResponse.json({ error: 'Word must be 100 characters or fewer' }, { status: 400 })
    }

    // Auth check
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Duplicate guard
    const { data: existing } = await supabase
      .from('words').select('id').eq('user_id', user.id).ilike('english_word', english_word).maybeSingle()
    if (existing) {
      return NextResponse.json({ error: `"${english_word}" is already in your list` }, { status: 409 })
    }

    // ── Try LLM ──────────────────────────────────────────────────────────────
    let bengali_translation = ''
    let synonyms: string[] = []
    let antonyms: string[] = []

    const llmResult = await enrichWord(english_word).catch(() => null)

    if (llmResult !== null) {
      // LLM gave us a valid response
      if (!llmResult.spelling_correct) {
        // Misspelled — return correction hint, do NOT insert
        return NextResponse.json(
          { error: 'spelling_error', correct_spelling: llmResult.correct_spelling || english_word },
          { status: 422 }
        )
      }
      bengali_translation = llmResult.bengali_translation ?? ''
      synonyms = Array.isArray(llmResult.synonyms) ? llmResult.synonyms : []
      antonyms = Array.isArray(llmResult.antonyms) ? llmResult.antonyms : []
    }

    // ── Fallback if LLM gave no translation ──────────────────────────────────
    if (!bengali_translation) {
      try {
        bengali_translation = await translateFallback(english_word)
      } catch {
        return NextResponse.json(
          { error: 'Could not translate word. Please try again.' },
          { status: 500 }
        )
      }
    }

    // ── Insert into Supabase ─────────────────────────────────────────────────
    const now = new Date().toISOString()
    const insertPayload: Record<string, unknown> = {
      user_id: user.id,
      english_word,
      bengali_translation,
      created_at: now,
      next_review_date: now,
      review_interval: 1,
    }

    // Only include synonyms/antonyms if the columns exist (graceful degradation)
    insertPayload.synonyms = synonyms
    insertPayload.antonyms = antonyms

    let insertResult = await supabase.from('words').insert(insertPayload).select().single()

    // PGRST204 = column not found in schema cache (migration not yet run)
    // Retry without the new columns so the core insert still works.
    if (insertResult.error?.code === 'PGRST204') {
      console.warn('synonyms/antonyms columns not found — inserting without them')
      delete insertPayload.synonyms
      delete insertPayload.antonyms
      insertResult = await supabase.from('words').insert(insertPayload).select().single()
    }

    if (insertResult.error) {
      console.error('Supabase insert error:', insertResult.error)
      return NextResponse.json({ error: 'Failed to save word. Please try again.' }, { status: 500 })
    }

    return NextResponse.json({ word: insertResult.data }, { status: 201 })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unexpected server error'
    console.error('POST /api/translate error:', message)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
