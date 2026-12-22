import { useEffect, useRef, useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'

const RESEND_SECONDS = 60
const DIGITS = 6

type Props = {
  email: string
  sent: boolean
  onBack: () => void
  onRecovered?: () => void
}

export default function SignupVerification({ email, sent, onBack, onRecovered }: Props) {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState<'verify' | 'resend' | null>(null)
  const [seconds, setSeconds] = useState(sent ? RESEND_SECONDS : 0)
  const input = useRef<HTMLInputElement>(null)
  const [name, domain] = email.split('@')
  const counting = seconds > 0

  useEffect(() => {
    if (!counting) return
    const end = Date.now() + RESEND_SECONDS * 1000
    const timer = window.setInterval(() => {
      setSeconds(Math.max(0, Math.ceil((end - Date.now()) / 1000)))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [counting])

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy || code.length !== DIGITS) return
    setBusy('verify')
    setError('')
    setNotice('')
    try {
      const { data, error } = await supabase.auth.verifyOtp({
        type: onRecovered ? 'recovery' : 'email', email, token: code,
      })
      if (!error) {
        if (!onRecovered) return
        if (!data?.session) throw new Error('Missing recovery session')
        onRecovered()
        return
      }
      if (error.status === 429) {
        setError('Too many attempts. Wait a moment and try again.')
      } else if (error.code === 'otp_expired' || error.status === 403) {
        setError('Invalid or expired code. Try again or request a new code.')
        setCode('')
      } else {
        setError('Could not verify the code. Please try again.')
      }
    } catch {
      setError('Check your connection and try again.')
    }
    setBusy(null)
    input.current?.focus()
  }

  async function resend() {
    if (busy || counting) return
    setBusy('resend')
    setError('')
    setNotice('')
    try {
      const { error } = onRecovered
        ? await supabase.auth.resetPasswordForEmail(email)
        : await supabase.auth.resend({ type: 'signup', email })
      if (error?.status === 429) {
        setSeconds(RESEND_SECONDS)
        setError('Too many requests. Please wait before trying again.')
      } else if (error) {
        setError('Could not send a code. Please try again.')
      } else {
        setCode('')
        setSeconds(RESEND_SECONDS)
        setNotice('Check your inbox for the latest code.')
        input.current?.focus()
      }
    } catch {
      setError('Check your connection and try again.')
    } finally {
      setBusy(null)
    }
  }

  return (
    <form className="login-form signup-verification" onSubmit={submit}>
      <h2>Verify your email</h2>
      <p id="verification-help">
        {onRecovered ? 'If an account exists, we sent a six-digit reset code to ' : sent ? 'Enter the six-digit code sent to ' : 'Your email is not verified. Enter the code sent to '}
        <strong>{name.slice(0, 2)}***@{domain}</strong>. Check your spam folder if needed.
      </p>
      <label className="verification-code">
        <span>Verification code</span>
        <input
          autoFocus type="text" inputMode="numeric" autoComplete="one-time-code"
          aria-describedby="verification-help" aria-invalid={!!error}
          value={code} readOnly={!!busy}
          onChange={event => {
            setCode(event.target.value.replace(/\D/g, '').slice(0, DIGITS))
            setError('')
          }}
          ref={input}
        />
        <span aria-hidden="true" className="verification-digits">
          {Array.from({ length: DIGITS }, (_, i) => (
            <span key={i} className={i === Math.min(code.length, DIGITS - 1) ? 'current' : ''}>{code[i]}</span>
          ))}
        </span>
      </label>
      {error && <p role="alert" className="login-error">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      <button type="submit" className="register" disabled={!!busy || code.length !== DIGITS}>
        {busy === 'verify' ? 'Verifying…' : onRecovered ? 'Verify code' : 'Verify account'}
      </button>
      <button type="button" disabled={!!busy || counting} onClick={resend}>
        {busy === 'resend' ? 'Sending…' : counting ? `Resend code in ${seconds}s` : 'Resend code'}
      </button>
      <button type="button" disabled={!!busy} onClick={onBack}>Change email</button>
    </form>
  )
}
