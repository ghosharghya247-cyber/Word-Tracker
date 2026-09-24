'use client'
import { useState } from 'react'

export default function PasswordField({ id = 'password', label = 'Password', autoComplete = 'current-password', placeholder = 'Enter your password' }: { id?: string; label?: string; autoComplete?: string; placeholder?: string }) {
  const [visible, setVisible] = useState(false)
  return <div className="auth-field"><label htmlFor={id}>{label}</label><div className="password-input"><input id={id} name={id} type={visible ? 'text' : 'password'} required autoComplete={autoComplete} placeholder={placeholder} /><button type="button" onClick={() => setVisible(!visible)} aria-label={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`} aria-pressed={visible}>{visible ? 'Hide' : 'Show'}</button></div></div>
}
