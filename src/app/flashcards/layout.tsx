import AppShell from '@/components/AppShell'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Flashcards',
  description: 'Spaced repetition flashcard review for your Word Tracker vocabulary.',
}

export default function FlashcardsLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>
}
