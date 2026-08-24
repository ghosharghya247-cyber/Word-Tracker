import { NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'

// ─── Types ─────────────────────────────────────────────────────────────────
interface DiscoveredWord {
  english_word: string
  bengali_translation: string
  reason: string // short "why this word" note from the LLM
  synonyms: string[]
  antonyms: string[]
}

// ─── Groq LLM call ─────────────────────────────────────────────────────────
async function generateDiscoveryWords(
  recentWords: { english_word: string; bengali_translation: string }[]
): Promise<DiscoveredWord[]> {
  const wordList = recentWords
    .map((w) => `${w.english_word} (${w.bengali_translation})`)
    .join(', ')

  const prompt = `You are a vocabulary coach helping a Bengali speaker learn English.

The learner's 10 most recent vocabulary words are:
${wordList}

Based on their current vocabulary level and interests, suggest exactly 5 new English words they should learn next.
Choose words that are:
- Related in theme, difficulty, or usage to their existing vocabulary
- Genuinely useful and enriching
- Progressively challenging but not overwhelming

Respond ONLY with a valid JSON array (no markdown, no explanation) in this exact format:
[
  {
    "english_word": "word",
    "bengali_translation": "বাংলা অনুবাদ",
    "reason": "One short sentence explaining why this word is recommended",
    "synonyms": ["synonym1", "synonym2"],
    "antonyms": ["antonym1", "antonym2"]
  }
]`

  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: 'openai/gpt-oss-20b',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      max_tokens: 1000,
    }),
  })

  if (!response.ok) {
    const err = await response.text()
    throw new Error(`Groq API error ${response.status}: ${err}`)
  }

  const data = await response.json()
  const content: string = data.choices?.[0]?.message?.content ?? ''

  // Strip any accidental markdown code fences
  const clean = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()

  const parsed: DiscoveredWord[] = JSON.parse(clean)

  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error('LLM returned unexpected format')
  }

  return parsed.slice(0, 5).map((w) => ({
    english_word: w.english_word ?? '',
    bengali_translation: w.bengali_translation ?? '',
    reason: w.reason ?? '',
    synonyms: Array.isArray(w.synonyms) ? w.synonyms : [],
    antonyms: Array.isArray(w.antonyms) ? w.antonyms : [],
  }))
}

// ─── GET /api/daily-discovery ───────────────────────────────────────────────
export async function GET() {
  try {
    const supabase = await createClient()

    // Auth check
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // ── Check for a cached discovery for today ──────────────────────────────
    const todayUTC = new Date().toISOString().slice(0, 10) // "YYYY-MM-DD"

    const { data: cached } = await supabase
      .from('daily_discovery')
      .select('words')
      .eq('user_id', user.id)
      .eq('discovery_date', todayUTC)
      .maybeSingle()

    if (cached?.words) {
      return NextResponse.json({ words: cached.words, cached: true })
    }

    // ── Fetch user's 10 most recent words ───────────────────────────────────
    const { data: recentWords, error: fetchError } = await supabase
      .from('words')
      .select('english_word, bengali_translation')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(10)

    if (fetchError) {
      throw new Error(`Failed to fetch words: ${fetchError.message}`)
    }

    // If the user has no words at all, return a starter set with pre-populated synonyms & antonyms
    if (!recentWords || recentWords.length === 0) {
      const starterWords: DiscoveredWord[] = [
        {
          english_word: 'serendipity',
          bengali_translation: 'আকস্মিক সুখকর আবিষ্কার',
          reason: 'A beautiful word to start your vocabulary journey.',
          synonyms: ['chance', 'fluke', 'coincidence', 'luck'],
          antonyms: ['misfortune', 'design', 'intent'],
        },
        {
          english_word: 'eloquent',
          bengali_translation: 'বাকপটু',
          reason: 'Describes someone who speaks or writes fluently and persuasively.',
          synonyms: ['articulate', 'expressive', 'fluent', 'persuasive'],
          antonyms: ['inarticulate', 'mute', 'hesitant'],
        },
        {
          english_word: 'resilient',
          bengali_translation: 'স্থিতিস্থাপক',
          reason: 'Useful in everyday conversations about strength and recovery.',
          synonyms: ['tough', 'adaptable', 'hardy', 'buoyant'],
          antonyms: ['fragile', 'vulnerable', 'weak'],
        },
        {
          english_word: 'ephemeral',
          bengali_translation: 'ক্ষণস্থায়ী',
          reason: 'Describes things that last only a short time — widely used in writing.',
          synonyms: ['fleeting', 'transient', 'temporary', 'brief'],
          antonyms: ['permanent', 'enduring', 'eternal'],
        },
        {
          english_word: 'benevolent',
          bengali_translation: 'দয়ালু',
          reason: 'A positive adjective you will encounter in literature and daily life.',
          synonyms: ['kind', 'generous', 'charitable', 'compassionate'],
          antonyms: ['malevolent', 'unkind', 'cruel'],
        },
      ]
      return NextResponse.json({ words: starterWords, cached: false })
    }

    // ── Call LLM ────────────────────────────────────────────────────────────
    const discoveredWords = await generateDiscoveryWords(recentWords)

    // ── Cache the result in Supabase ────────────────────────────────────────
    await supabase.from('daily_discovery').upsert(
      {
        user_id: user.id,
        discovery_date: todayUTC,
        words: discoveredWords,
      },
      { onConflict: 'user_id,discovery_date' }
    )

    return NextResponse.json({ words: discoveredWords, cached: false })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unexpected server error'
    console.error('GET /api/daily-discovery error:', message)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
