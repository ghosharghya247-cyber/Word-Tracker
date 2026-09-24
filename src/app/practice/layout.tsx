import AppShell from '@/components/AppShell'
import type { Metadata } from 'next'
export const metadata: Metadata = {
  title: 'Practice',
  description: 'AI-powered vocabulary practice with Rex, your aggressive English tutor.',
}
export default function PracticeLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>
}
