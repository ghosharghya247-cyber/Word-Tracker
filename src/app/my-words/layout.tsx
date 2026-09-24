import AppShell from '@/components/AppShell'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'My Words — Word Tracker',
  description: 'Browse all your saved words with Bengali translations, synonyms and antonyms.',
}

export default function MyWordsLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>
}
