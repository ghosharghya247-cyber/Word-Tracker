import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // RLS ensures the row belongs to the user, but we also check explicitly
  const { error } = await supabase
    .from('words')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ success: true })
}

/**
 * PATCH /api/words/:id
 * Body: { action: 'remembered' | 'forgot' }
 *
 * SRS logic (mirrors queries.sql Q2 / Q3):
 *   remembered → interval *= 2, next_review_date += new interval (days)
 *   forgot     → interval  = 1, next_review_date  = tomorrow
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await request.json()
  const action: string = body?.action

  if (action !== 'remembered' && action !== 'forgot') {
    return NextResponse.json(
      { error: 'action must be "remembered" or "forgot"' },
      { status: 400 }
    )
  }

  // Fetch current row to read existing interval
  const { data: word, error: fetchError } = await supabase
    .from('words')
    .select('review_interval')
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  if (fetchError || !word) {
    return NextResponse.json({ error: 'Word not found' }, { status: 404 })
  }

  const now = Date.now()
  let newInterval: number
  let nextReviewDate: string

  if (action === 'remembered') {
    newInterval = word.review_interval * 2
    nextReviewDate = new Date(now + newInterval * 24 * 60 * 60 * 1000).toISOString()
  } else {
    // forgot
    newInterval = 1
    nextReviewDate = new Date(now + 24 * 60 * 60 * 1000).toISOString()
  }

  const { error: updateError } = await supabase
    .from('words')
    .update({ review_interval: newInterval, next_review_date: nextReviewDate })
    .eq('id', id)
    .eq('user_id', user.id)

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 })
  }

  return NextResponse.json({ success: true, review_interval: newInterval, next_review_date: nextReviewDate })
}

