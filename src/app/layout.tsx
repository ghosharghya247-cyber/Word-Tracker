import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: {
    default: 'Word Tracker',
    template: '%s | Word Tracker',
  },
  description:
    'Track your vocabulary, notes, and progress with Word Tracker — a clean, minimal productivity app.',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  )
}
