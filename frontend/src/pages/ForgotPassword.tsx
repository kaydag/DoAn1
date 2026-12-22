import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'

type Props = {
  email: string
  onEmailChange: (email: string) => void
  onBack?: () => void
}

export default function ForgotPassword({ email, onEmailChange, onBack }: Props) {
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (sending) return
    setSending(true)
    setError('')
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: new URL('/reset-password', window.location.origin).href,
      })
      if (!error) setSent(true)
      else if (error.status === 429) setError('Too many requests. Please wait before trying again.')
      else setError('Could not send the reset link. Please try again.')
    } catch {
      setError('Check your connection and try again.')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="recovery-panel">
      {sent ? (
        <>
          <h2>Check your email</h2>
          <p role="status">If an account exists for {email}, you’ll receive a password reset link. Check your spam folder too.</p>
          <button type="button" onClick={() => setSent(false)}>Try another email</button>
        </>
      ) : (
        <>
          <h2>Forgot password?</h2>
          <p>Enter your account email and we’ll send you a link to reset your password.</p>
          <form onSubmit={submit} className="login-form">
            <label>
              Email
              <input type="email" autoComplete="email" required autoFocus value={email}
                placeholder="you@example.com" disabled={sending}
                onChange={e => { onEmailChange(e.target.value); setError('') }} />
            </label>
            {error && <p role="alert" className="login-error">{error}</p>}
            <button type="submit" disabled={sending} className="register">
              {sending ? 'Sending…' : 'Send reset link'}
            </button>
          </form>
        </>
      )}
      {onBack ? (
        <button type="button" onClick={onBack}>Back to login</button>
      ) : (
        <Link to="/login">Back to login</Link>
      )}
    </div>
  )
}
