'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import AuthFrame from '@/components/AuthFrame'
import PasswordField from '@/components/PasswordField'
import Icon from '@/components/Icon'
import { login } from '@/app/auth/actions'

export default function LoginPage() {
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    const formData = new FormData(event.currentTarget)
    startTransition(async () => {
      const result = await login(formData)
      if (result?.error) setError(result.error)
    })
  }

  return (
    <AuthFrame mode="login">
      {error && <div className="auth-error" role="alert">{error}</div>}
      <form onSubmit={handleSubmit} className="auth-form">
        <div className="auth-field"><label htmlFor="email">Email address</label><input id="email" name="email" type="email" autoComplete="email" required placeholder="you@example.com" /></div>
        <PasswordField />
        <button type="submit" disabled={isPending} className="studio-button">{isPending ? 'Signing in…' : 'Step back inside'}{isPending ? <span className="button-spinner" /> : <Icon name="arrow" size={18} />}</button>
      </form>
      <p className="auth-switch">New around here? <Link href="/signup">Make yourself at home ↗</Link></p>
    </AuthFrame>
  )
}
