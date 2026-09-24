import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import type { Word } from '@/types/word'
import WordLibrary from '@/components/WordLibrary'

export default async function MyWordsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: words } = await supabase
    .from('words')
    .select('*')
    .eq('user_id', user.id)
    .order('english_word', { ascending: true })

  const safeWords: Word[] = (words ?? []).map((w) => ({
    ...w,
    review_count: w.review_count ?? 0,
    correct_count: w.correct_count ?? 0,
    last_reviewed_at: w.last_reviewed_at ?? null,
  }))
  return <WordLibrary words={safeWords} />
}
