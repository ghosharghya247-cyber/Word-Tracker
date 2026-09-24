'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import AuthFrame from '@/components/AuthFrame'
import PasswordField from '@/components/PasswordField'
import Icon from '@/components/Icon'
import { signup } from '@/app/auth/actions'

export default function SignUpPage() {
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    const formData = new FormData(event.currentTarget)
    const password = formData.get('password') as string
    const confirm = formData.get('confirmPassword') as string

    if (password !== confirm) {
      setError('Passwords do not match.')
      return
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }

    startTransition(async () => {
      const result = await signup(formData)
      if (result?.error) {
        setError(result.error)
      }
    })
  }

  return (
    <AuthFrame mode="signup">
      {error && <div className="auth-error" role="alert">{error}</div>}
      <form onSubmit={handleSubmit} className="auth-form">
        <div className="auth-field"><label htmlFor="email">Email address</label><input id="email" name="email" type="email" autoComplete="email" required placeholder="you@example.com" /></div>
        <PasswordField autoComplete="new-password" placeholder="At least 6 characters" /><PasswordField id="confirmPassword" label="Confirm password" autoComplete="new-password" placeholder="One more time" />
        <button type="submit" disabled={isPending} className="studio-button">{isPending ? 'Creating your account…' : 'Start your word journey'}{isPending ? <span className="button-spinner" /> : <Icon name="arrow" size={18} />}</button>
      </form>
      <p className="auth-switch">Already have a collection? <Link href="/login">Sign in ↗</Link></p>
    </AuthFrame>
  )
}
