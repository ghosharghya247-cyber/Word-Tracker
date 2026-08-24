import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'

// ─── LLM Helper for Synonyms/Antonyms Fallback ──────────────────────────────
async function fetchSynonymsAntonyms(word: string): Promise<{ synonyms: string[]; antonyms: string[] }> {
  try {
    const systemPrompt =
      'You are a JSON-only API. You MUST respond with a single valid JSON object and absolutely nothing else — no prose, no markdown, no code fences, no explanation.'

    const userPrompt = `Provide English synonyms and antonyms for the word "${word}".

Return exactly this JSON shape:
{"synonyms":[],"antonyms":[]}

Rules:
- synonyms: array of up to 4 English synonyms for "${word}".
- antonyms: array of up to 4 English antonyms for "${word}".`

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
        max_tokens: 250,
      }),
    })

    if (!response.ok) return { synonyms: [], antonyms: [] }

    const data = await response.json()
    const content: string = data.choices?.[0]?.message?.content ?? ''
    const jsonMatch = content.match(/\{[\s\S]*?\}/)
    if (!jsonMatch) return { synonyms: [], antonyms: [] }

    const parsed = JSON.parse(jsonMatch[0])
    return {
      synonyms: Array.isArray(parsed.synonyms) ? parsed.synonyms : [],
      antonyms: Array.isArray(parsed.antonyms) ? parsed.antonyms : [],
    }
  } catch {
    return { synonyms: [], antonyms: [] }
  }
}

// POST /api/daily-discovery/add
// Body: { english_word: string, bengali_translation: string, synonyms?: string[], antonyms?: string[] }
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const english_word: string = (body?.english_word ?? '').trim()
    const bengali_translation: string = (body?.bengali_translation ?? '').trim()
    let synonyms: string[] = Array.isArray(body?.synonyms) ? body.synonyms : []
    let antonyms: string[] = Array.isArray(body?.antonyms) ? body.antonyms : []

    if (!english_word || !bengali_translation) {
      return NextResponse.json(
        { error: 'english_word and bengali_translation are required' },
        { status: 400 }
      )
    }

    // Auth check
    const supabase = await createClient()
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Duplicate guard
    const { data: existing } = await supabase
      .from('words')
      .select('id')
      .eq('user_id', user.id)
      .ilike('english_word', english_word)
      .maybeSingle()

    if (existing) {
      return NextResponse.json(
        { error: `"${english_word}" is already in your list` },
        { status: 409 }
      )
    }

    // If synonyms or antonyms are missing/empty, enrich via Groq LLM
    if (synonyms.length === 0 && antonyms.length === 0) {
      const enriched = await fetchSynonymsAntonyms(english_word)
      synonyms = enriched.synonyms
      antonyms = enriched.antonyms
    }

    // Insert word into Supabase
    const now = new Date().toISOString()
    const insertPayload: Record<string, unknown> = {
      user_id: user.id,
      english_word,
      bengali_translation,
      synonyms,
      antonyms,
      created_at: now,
      next_review_date: now,
      review_interval: 1,
    }

    let insertResult = await supabase
      .from('words')
      .insert(insertPayload)
      .select()
      .single()

    // PGRST204 = column not found in schema cache (migration not yet run)
    if (insertResult.error?.code === 'PGRST204') {
      console.warn('synonyms/antonyms columns not found — inserting without them')
      delete insertPayload.synonyms
      delete insertPayload.antonyms
      insertResult = await supabase.from('words').insert(insertPayload).select().single()
    }

    if (insertResult.error) {
      console.error('Supabase insert error:', insertResult.error)
      return NextResponse.json(
        { error: 'Failed to save word. Please try again.' },
        { status: 500 }
      )
    }

    return NextResponse.json({ word: insertResult.data }, { status: 201 })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unexpected server error'
    console.error('POST /api/daily-discovery/add error:', message)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
