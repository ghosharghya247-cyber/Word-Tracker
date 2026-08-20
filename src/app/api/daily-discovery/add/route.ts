import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'

// POST /api/daily-discovery/add
// Body: { english_word: string, bengali_translation: string }
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const english_word: string = (body?.english_word ?? '').trim()
    const bengali_translation: string = (body?.bengali_translation ?? '').trim()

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

    // Insert word
    const now = new Date().toISOString()
    const { data: word, error: insertError } = await supabase
      .from('words')
      .insert({
        user_id: user.id,
        english_word,
        bengali_translation,
        created_at: now,
        next_review_date: now,
        review_interval: 1,
      })
      .select()
      .single()

    if (insertError) {
      console.error('Supabase insert error:', insertError)
      return NextResponse.json(
        { error: 'Failed to save word. Please try again.' },
        { status: 500 }
      )
    }

    return NextResponse.json({ word }, { status: 201 })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unexpected server error'
    console.error('POST /api/daily-discovery/add error:', message)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
