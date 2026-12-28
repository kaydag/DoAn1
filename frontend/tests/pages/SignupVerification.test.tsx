import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import Login from '../../src/pages/Login'
import SignupVerification from '../../src/components/SignupVerification'

const auth = vi.hoisted(() => ({
  signUp: vi.fn(), signInWithPassword: vi.fn(), verifyOtp: vi.fn(), resend: vi.fn(),
}))
vi.mock('../../src/lib/supabase', () => ({ supabase: { auth } }))
vi.mock('../../src/contexts/AuthContext', () => ({ useAuth: () => ({ session: null, loading: false }) }))

const email = 'green@example.org'
beforeEach(() => {
  vi.resetAllMocks()
  auth.signUp.mockResolvedValue({ data: { session: null }, error: null })
})
afterEach(() => vi.useRealTimers())

function start(route = '/register', password = route === '/register' ? 'Example!' : 'example-password', confirmation = password) {
  render(<MemoryRouter initialEntries={[route]}><Login /></MemoryRouter>)
  if (route === '/register') {
    fireEvent.change(screen.getByLabelText('Display name'), { target: { value: 'Green User' } })
  }
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: email } })
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: password } })
  if (route === '/register') {
    fireEvent.change(screen.getByLabelText('Confirm password'), { target: { value: confirmation } })
  }
  fireEvent.click(screen.getByRole('button', { name: route === '/register' ? /Create account/ : /Log in/ }))
}

it('uses signup, accepts a pasted code with leading zero and verifies the same email', async () => {
  auth.verifyOtp.mockResolvedValue({ error: null })
  start()
  const field = await screen.findByLabelText('Verification code')
  expect(auth.signUp).toHaveBeenCalledWith({
    email,
    password: 'Example!',
    options: { data: { display_name: 'Green User' } },
  })
  expect(screen.getByText('Resend code in 60s')).toBeDisabled()
  const verify = screen.getByText('Verify account')
  expect(verify).toBeDisabled()
  fireEvent.change(field, { target: { value: '01 23-45' } })
  fireEvent.click(verify)
  await waitFor(() => expect(auth.verifyOtp).toHaveBeenCalledWith({ email, token: '012345', type: 'email' }))
})

it('allows retry after expiration and clears the password on changing email', async () => {
  auth.verifyOtp.mockResolvedValue({ error: { code: 'otp_expired', status: 403 } })
  start()
  const field = await screen.findByLabelText('Verification code')
  fireEvent.change(field, { target: { value: '123456' } })
  fireEvent.click(screen.getByText('Verify account'))
  expect(await screen.findByRole('alert')).toHaveTextContent('Invalid or expired')
  expect(field).toHaveValue('')
  fireEvent.click(screen.getByText('Change email'))
  expect(screen.getByLabelText('Password')).toHaveValue('')
})

it('resends signup confirmation after the cooldown and restarts the timer', async () => {
  vi.useFakeTimers()
  auth.resend.mockResolvedValue({ error: null })
  render(<SignupVerification email={email} sent onBack={vi.fn()} />)
  act(() => vi.advanceTimersByTime(60000))
  await act(async () => { fireEvent.click(screen.getByText('Resend code')) })
  expect(auth.resend).toHaveBeenCalledWith({ type: 'signup', email })
  expect(screen.getByText('Resend code in 60s')).toBeDisabled()
})

it('offers verification only when login reports an unconfirmed address', async () => {
  auth.signInWithPassword.mockResolvedValue({ data: {}, error: { code: 'email_not_confirmed' } })
  start('/login')
  expect(await screen.findByText('Resend code')).toBeEnabled()
  expect(auth.signUp).not.toHaveBeenCalled()
})

it('keeps confirmed accounts on password login', async () => {
  auth.signInWithPassword.mockResolvedValue({ data: { session: {} }, error: null })
  start('/login')
  await waitFor(() => expect(screen.getByLabelText('Password')).toHaveValue(''))
  expect(auth.signInWithPassword).toHaveBeenCalledWith({ email, password: 'example-password' })
  expect(screen.queryByText('Verify account')).not.toBeInTheDocument()
})

it.each(['email_exists', 'user_already_exists'])('keeps duplicate signups out of OTP for %s', async (code) => {
  auth.signUp.mockResolvedValue({ data: { user: null, session: null }, error: { code } })
  start()
  expect(await screen.findByRole('alert')).toHaveTextContent('This email is already registered')
  expect(screen.queryByText('Verify account')).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Already have an account? Log in' }))
  expect(screen.getByLabelText('Email')).toHaveValue(email)
  expect(screen.getByLabelText('Password')).toHaveValue('')
  expect(screen.getByText('Forgot password?')).toBeInTheDocument()
})

it('does not claim that a confirmation was sent for an empty identity list', async () => {
  auth.signUp.mockResolvedValue({ data: { user: { identities: [] }, session: null }, error: null })
  start()
  expect(await screen.findByRole('alert')).toHaveTextContent('may already be registered')
  expect(screen.queryByText('Verify account')).not.toBeInTheDocument()
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'another@example.org' } })
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})

it.each(['Abcdef!', 'abcdefg!', 'ABCDEFG!', 'Abcdefgh', 'Abcdefg ', 'Abcdefg1'])('blocks weak signup passwords: %s', (value) => {
  start('/register', value)
  expect(screen.getByLabelText('Password')).toHaveAccessibleDescription(/at least 8 characters/i)
  expect(screen.getByRole('alert')).toHaveTextContent('does not meet')
  expect(auth.signUp).not.toHaveBeenCalled()
})

it('blocks mismatched passwords and clears the error on correction', () => {
  start('/register', 'Example!', 'Example?')
  expect(screen.getByRole('alert')).toHaveTextContent('Passwords do not match')
  expect(auth.signUp).not.toHaveBeenCalled()
  fireEvent.change(screen.getByLabelText('Confirm password'), { target: { value: 'Example!' } })
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})

it('updates each password check as the user types and deletes characters', () => {
  render(<MemoryRouter initialEntries={['/register']}><Login /></MemoryRouter>)
  const field = screen.getByLabelText('Password')
  const rules = screen.getAllByRole('listitem')
  const check = (value: string, expected: boolean[]) => {
    fireEvent.change(field, { target: { value } })
    expect(rules.map(rule => rule.classList.contains('met'))).toEqual(expected)
    expect(rules.map(rule => rule.textContent?.includes('\u2713'))).toEqual(expected)
  }
  check('', [false, false, false, false])
  check('a', [false, true, false, false])
  check('aB!', [false, true, true, true])
  check('Example!', [true, true, true, true])
  check('Example', [false, true, true, false])
  expect(auth.signUp).not.toHaveBeenCalled()
})

it('switches both forms when clicking the question itself', () => {
  render(<MemoryRouter initialEntries={['/login']}><Login /></MemoryRouter>)
  fireEvent.click(screen.getByText('New to Green Habit?'))
  expect(screen.getByLabelText('Confirm password')).toBeInTheDocument()
  fireEvent.click(screen.getByText('Already have an account?'))
  expect(screen.queryByLabelText('Confirm password')).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'New to Green Habit? Register' })).toBeEnabled()
})

it('updates the match indicator when either password changes', () => {
  render(<MemoryRouter initialEntries={['/register']}><Login /></MemoryRouter>)
  const first = screen.getByLabelText('Password')
  const second = screen.getByLabelText('Confirm password')
  expect(second).toHaveAccessibleDescription('Passwords must match')
  fireEvent.change(first, { target: { value: 'Example!' } })
  fireEvent.change(second, { target: { value: 'Example!' } })
  expect(screen.getByText('Passwords match')).toHaveClass('met')
  fireEvent.change(first, { target: { value: 'Example?' } })
  expect(screen.getByText('Passwords do not match yet')).not.toHaveClass('met')
  fireEvent.change(second, { target: { value: '' } })
  expect(second).toHaveAccessibleDescription('Passwords must match')
})
