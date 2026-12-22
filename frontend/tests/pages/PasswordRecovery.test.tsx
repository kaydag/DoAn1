import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { beforeEach, expect, it, vi } from 'vitest'
import Login from '../../src/pages/Login'

const auth = vi.hoisted(() => ({ resetPasswordForEmail: vi.fn(), updateUser: vi.fn() }))
const state = vi.hoisted(() => ({ session: null as object | null, recoveryActive: false, loading: false }))
vi.mock('../../src/lib/supabase', () => ({ supabase: { auth } }))
vi.mock('../../src/contexts/AuthContext', () => ({ useAuth: () => state }))

beforeEach(() => {
  vi.resetAllMocks()
  state.session = null
  state.recoveryActive = false
})

function show(path = '/login') {
  render(<MemoryRouter initialEntries={[path]}>
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/reset-password" element={<Login key="reset" recovery="reset" />} />
    </Routes>
  </MemoryRouter>)
}

it('opens recovery without credentials and only sends the request from the inline form', async () => {
  auth.resetPasswordForEmail.mockResolvedValue({ error: null })
  show()
  fireEvent.click(screen.getByRole('button', { name: 'Forgot password?' }))
  expect(screen.queryByLabelText('Password')).not.toBeInTheDocument()
  expect(auth.resetPasswordForEmail).not.toHaveBeenCalled()
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'test@example.org' } })
  fireEvent.click(screen.getByText('Send reset link'))
  expect(await screen.findByRole('status')).toHaveTextContent('If an account exists')
  expect(auth.resetPasswordForEmail).toHaveBeenCalledWith('test@example.org', {
    redirectTo: window.location.origin + '/reset-password',
  })
  fireEvent.click(screen.getByText('Back to login'))
  expect(screen.getByLabelText('Password')).toBeInTheDocument()
  expect(screen.getByLabelText('Email')).toHaveValue('test@example.org')
})

it('shows a retry message for rate limits', async () => {
  auth.resetPasswordForEmail.mockResolvedValue({ error: { status: 429 } })
  show()
  fireEvent.click(screen.getByRole('button', { name: 'Forgot password?' }))
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'test@example.org' } })
  fireEvent.click(screen.getByText('Send reset link'))
  expect(await screen.findByRole('alert')).toHaveTextContent('Too many requests')
})

it('does not accept an ordinary session as a recovery link', () => {
  state.session = {}
  show('/reset-password')
  expect(screen.getByRole('alert')).toHaveTextContent('expired')
  expect(screen.queryByLabelText('New password')).not.toBeInTheDocument()
})

it('checks password confirmation and updates the recovery session', async () => {
  state.session = {}
  state.recoveryActive = true
  auth.updateUser.mockResolvedValue({ error: null })
  show('/reset-password')
  expect(screen.queryByLabelText('Email')).not.toBeInTheDocument()
  fireEvent.change(screen.getByLabelText('New password'), { target: { value: 'Example!' } })
  fireEvent.change(screen.getByLabelText('Confirm password'), { target: { value: 'Example?' } })
  fireEvent.click(screen.getByText('Update password'))
  expect(auth.updateUser).not.toHaveBeenCalled()
  fireEvent.change(screen.getByLabelText('Confirm password'), { target: { value: 'Example!' } })
  fireEvent.click(screen.getByText('Update password'))
  await waitFor(() => expect(auth.updateUser).toHaveBeenCalledWith({ password: 'Example!' }))
  expect(await screen.findByText('Password updated')).toBeInTheDocument()
})

it('keeps the email and clears the password when switching in place', () => {
  show()
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'test@example.org' } })
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'private' } })
  fireEvent.click(screen.getByText('Forgot password?'))
  expect(screen.getByLabelText('Email')).toHaveValue('test@example.org')
  fireEvent.click(screen.getByRole('button', { name: 'Back to login' }))
  expect(screen.getByLabelText('Password')).toHaveValue('')
  expect(auth.resetPasswordForEmail).not.toHaveBeenCalled()
})
