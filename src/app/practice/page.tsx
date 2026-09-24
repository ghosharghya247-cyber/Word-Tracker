import StudyHeading from '@/components/StudyHeading'
import { redirect } from 'next/navigation'
import { createClient } from '@/utils/supabase/server'
import ChatInterface from '@/components/ChatInterface'

export default async function PracticePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // Pass word count so the client can show a warning if empty
  const { count } = await supabase
    .from('words')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)

  return (
    <div className="study-chat-page flex flex-col" style={{ background: 'var(--parchment)' }}>
      <StudyHeading mode="chat" weak={false} />
      {/* Chat fills remaining height */}
      <ChatInterface wordCount={count ?? 0} />
    </div>
  )
}
