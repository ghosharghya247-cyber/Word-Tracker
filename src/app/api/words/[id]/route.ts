import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'

// ─── Rating type ──────────────────────────────────────────────────────────────
export type Rating = 'again' | 'hard' | 'good' | 'easy'
const VALID_RATINGS: Rating[] = ['again', 'hard', 'good', 'easy']

/**
 * Lightweight 4-grade interval scheduler
 * ────────────────────────────────────────────────────────────────────────────
 * Inspired by SM-2 but kept intentionally simple — no floating-point
 * easiness factor to drift or explain to users.
 *
 * Grade → new interval (days):
 *   again  →  1                            (reset — show again tomorrow)
 *   hard   →  max(1, floor(prev × 1.2))   (small growth; stays in learning)
 *   good   →  prev × 2                    (standard doubling — same as old "remembered")
 *   easy   →  prev × 3                    (accelerated — you know it cold)
 *
 * Mastery counter logic:
 *   again / hard → NOT counted as correct (user is still struggling)
 *   good  / easy → counted as correct (solid recall)
 *
 * This keeps mastery percentages honest: Hard answers don't inflate accuracy.
 */
function nextInterval(currentInterval: number, rating: Rating): number {
  switch (rating) {
    case 'again': return 1
    case 'hard':  return Math.max(1, Math.floor(currentInterval * 1.2))
    case 'good':  return currentInterval * 2
    case 'easy':  return currentInterval * 3
  }
}

/** again / hard do not increment correct_count */
function isCorrect(rating: Rating): boolean {
  return rating === 'good' || rating === 'easy'
}

// ─── DELETE /api/words/:id ────────────────────────────────────────────────────
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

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

// ─── PATCH /api/words/:id ─────────────────────────────────────────────────────
/**
 * Body: { rating: 'again' | 'hard' | 'good' | 'easy' }
 *
 * Also accepts legacy { action: 'remembered' | 'forgot' } for backwards
 * compatibility — maps to good / again respectively.
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await request.json()

  // Support new `rating` field; fall back to legacy `action` mapping
  let rating: Rating
  if (body?.rating && VALID_RATINGS.includes(body.rating)) {
    rating = body.rating as Rating
  } else if (body?.action === 'remembered') {
    rating = 'good'
  } else if (body?.action === 'forgot') {
    rating = 'again'
  } else {
    return NextResponse.json(
      { error: 'rating must be one of: again, hard, good, easy' },
      { status: 400 }
    )
  }

  // Fetch current row to read existing interval + mastery counters
  const { data: word, error: fetchError } = await supabase
    .from('words')
    .select('review_interval, review_count, correct_count')
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  if (fetchError || !word) {
    return NextResponse.json({ error: 'Word not found' }, { status: 404 })
  }

  const now = Date.now()
  const newInterval = nextInterval(word.review_interval, rating)
  const nextReviewDate = new Date(now + newInterval * 24 * 60 * 60 * 1000).toISOString()

  // Mastery counters
  const currentReviewCount = word.review_count ?? 0
  const currentCorrectCount = word.correct_count ?? 0

  const newReviewCount = currentReviewCount + 1
  const newCorrectCount = isCorrect(rating) ? currentCorrectCount + 1 : currentCorrectCount

  const { error: updateError } = await supabase
    .from('words')
    .update({
      review_interval: newInterval,
      next_review_date: nextReviewDate,
      review_count: newReviewCount,
      correct_count: newCorrectCount,
      last_reviewed_at: new Date(now).toISOString(),
    })
    .eq('id', id)
    .eq('user_id', user.id)

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 })
  }

  // Best-effort history insert — non-blocking.
  // If word_reviews table doesn't exist yet (migration not run), this silently fails
  // and the main review response is returned normally.
  supabase.from('word_reviews').insert({
    user_id: user.id,
    word_id: id,
    rating,
    reviewed_at: new Date(now).toISOString(),
    previous_interval: word.review_interval,
    new_interval: newInterval,
  }).then(() => { /* fire-and-forget */ })

  return NextResponse.json({
    success: true,
    rating,
    review_interval: newInterval,
    next_review_date: nextReviewDate,
    review_count: newReviewCount,
    correct_count: newCorrectCount,
  })
}
