import StudyHeading from '@/components/StudyHeading'
import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import ChatInterface from '@/components/ChatInterface'
import type { Word } from '@/types/word'
import { isWeakWord, weakScore } from '@/types/word'

export default async function WeakPracticePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data } = await supabase
    .from('words')
    .select('*')
    .eq('user_id', user.id)

  const allWords: Word[] = (data ?? []).map((w) => ({
    ...w,
    review_count: w.review_count ?? 0,
    correct_count: w.correct_count ?? 0,
    last_reviewed_at: w.last_reviewed_at ?? null,
  }))

  // Filter to weak words sorted by weakness score, then cap at 5 for Rex context
  const weakWords = allWords
    .filter(isWeakWord)
    .sort((a, b) => weakScore(b) - weakScore(a))
    .slice(0, 5)

  // The focusWords array passed to ChatInterface (only what Rex needs)
  const focusWords = weakWords.map((w) => ({
    english_word: w.english_word,
    bengali_translation: w.bengali_translation,
  }))

  const totalCount = allWords.length

  return (
    <div className="study-chat-page flex flex-col" style={{ background: 'var(--parchment)' }}>
      <StudyHeading mode="chat" weak={true} />
      {/* Chat fills remaining height */}
      <ChatInterface wordCount={totalCount} focusWords={focusWords.length > 0 ? focusWords : undefined} />
    </div>
  )
}
