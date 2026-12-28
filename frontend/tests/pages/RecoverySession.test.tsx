import type { AuthChangeEvent, Session } from '@supabase/supabase-js'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom'
import { expect, it, vi } from 'vitest'
import { AuthProvider } from '../../src/contexts/AuthProvider'
import Login from '../../src/pages/Login'

type Listener = (event: AuthChangeEvent, session: Session | null) => void
const auth = vi.hoisted(() => ({
  getSession: vi.fn(),
  onAuthStateChange: vi.fn(),
  updateUser: vi.fn(),
}))
vi.mock('../../src/lib/supabase', () => ({ supabase: { auth } }))
vi.mock('../../src/services/studentService', () => ({ getStudentProfile: async () => null }))

it('NT05: a recovery session stays on reset until the password is saved, then loses recovery access', async () => {
  const session = { user: { id: 'learner' } } as Session
  let notify: Listener
  auth.getSession.mockResolvedValue({ data: { session } })
  auth.onAuthStateChange.mockImplementation((listener: Listener) => {
    notify = listener
    return { data: { subscription: { unsubscribe: vi.fn() } } }
  })
  auth.updateUser.mockImplementation(async () => {
    notify('USER_UPDATED', session)
    return { error: null }
  })

  render(
    <MemoryRouter initialEntries={['/reset-password']}>
      <AuthProvider>
        <Routes>
          <Route path="/reset-password" element={<Login recovery="reset" />} />
          <Route path="/login" element={<Link to="/reset-password">Reopen reset</Link>} />
          <Route path="/dashboard" element={<p>Dashboard</p>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  )
  expect(await screen.findByRole('alert')).toHaveTextContent('expired')
  act(() => notify('PASSWORD_RECOVERY', session))
  const field = await screen.findByLabelText('New password')
  fireEvent.change(field, { target: { value: 'Example!' } })
  fireEvent.change(screen.getByLabelText('Confirm password'), { target: { value: 'Example!' } })
  fireEvent.click(screen.getByRole('button', { name: 'Update password' }))
  expect(await screen.findByText('Password updated')).toBeInTheDocument()
  expect(auth.updateUser).toHaveBeenCalledExactlyOnceWith({ password: 'Example!' })
  expect(screen.queryByText('Dashboard')).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('link', { name: 'Continue' }))
  fireEvent.click(await screen.findByRole('link', { name: 'Reopen reset' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('expired')
})
