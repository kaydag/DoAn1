import { useState, type FormEvent } from 'react'
import SignupVerification from '../components/SignupVerification'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'

type Props = {
  email: string
  onEmailChange: (email: string) => void
  onRecovered: () => void
  onBack?: () => void
}

export default function ForgotPassword({ email, onEmailChange, onBack, onRecovered }: Props) {
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (sending) return
    setSending(true)
    setError('')
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim())
      if (!error) setSent(true)
      else if (error.status === 429) setError('Too many requests. Please wait before trying again.')
      else setError('Could not send the reset code. Please try again.')
    } catch {
      setError('Check your connection and try again.')
    } finally {
      setSending(false)
    }
  }

  if (sent) {
    return (
      <SignupVerification
        email={email.trim()}
        sent
        onBack={() => setSent(false)}
        onRecovered={onRecovered}
      />
    )
  }

  return (
    <div className="recovery-panel">
      <h2>Forgot password?</h2>
      <p>Enter your account email and we’ll send you a verification code to reset your password.</p>
      <form onSubmit={submit} className="login-form">
        <label>
          Email
          <input type="email" autoComplete="email" required autoFocus value={email}
            placeholder="you@example.com" disabled={sending}
            onChange={e => { onEmailChange(e.target.value); setError('') }} />
        </label>
        {error && <p role="alert" className="login-error">{error}</p>}
        <button type="submit" disabled={sending} className="register">
          {sending ? 'Sending…' : 'Send reset code'}
        </button>
      </form>
      {onBack ? (
        <button type="button" onClick={onBack}>Back to login</button>
      ) : (
        <Link to="/login">Back to login</Link>
      )}
    </div>
  )
}
