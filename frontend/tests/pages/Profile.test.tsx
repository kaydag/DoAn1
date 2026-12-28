import { useSyncExternalStore } from 'react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { parseBirthday } from '../../src/lib/birthday'
import { cropGeometry } from '../../src/lib/cropGeometry'
import Login from '../../src/pages/Login'
import Dashboard from '../../src/pages/Dashboard'
import Profile from '../../src/pages/Profile'
import StudentLayout from '../../src/components/student/StudentLayout'
import { profileNames, saveProfile, validPhoto } from '../../src/services/profileService'

const mocks = vi.hoisted(() => ({
  signUp: vi.fn(), verifyOtp: vi.fn(), signInWithPassword: vi.fn(),
  download: vi.fn(), upload: vi.fn(), maybeSingle: vi.fn(), upsert: vi.fn(), remove: vi.fn(), updateDisplayName: vi.fn(),
  publish: () => {},
  session: null as null | { user: { id: string; email: string } },
}))
vi.mock('../../src/contexts/AuthContext', () => ({
  useAuth: function useAuth() { return { session: useSyncExternalStore(notify => { mocks.publish = notify; return () => {} }, () => mocks.session), role: 'student', loading: false, updateDisplayName: mocks.updateDisplayName } },
}))
// Profile tests cover account navigation independently of learning API requests.
vi.mock('../../src/services/dashboardService', () => ({
  getDashboardPageData: async () => ({
    completedLessons: 0, totalLessons: 0, topics: [],
    continueLearning: null, greenActionsToday: null,
  }),
}))
vi.mock('../../src/lib/supabase', () => ({
  supabase: {
    auth: mocks,
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle: mocks.maybeSingle }) }),
      upsert: mocks.upsert,
    }),
    storage: { from: () => ({ remove: mocks.remove, upload: mocks.upload, download: mocks.download }) },
  },
}))

const session = { user: { id: 'member-1', email: 'test@example.org' } }
const fields = { display_name: 'Lee Casey', first_name: 'Casey', last_name: 'Lee', address: 'Hanoi', birth_date: '2004-02-29', avatar_crop: null, cover_crop: null, bio: 'Cycling' }

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

beforeEach(() => {
  vi.resetAllMocks()
  mocks.session = session
  mocks.maybeSingle.mockResolvedValue({ data: null, error: null })
  mocks.upsert.mockResolvedValue({ error: null })
})

function show(path = '/profile') {
  render(<MemoryRouter initialEntries={[path]}>
    <Routes>
      <Route path="/register" element={<Login />} />
      <Route path="/login" element={<Login />} />
      <Route element={<StudentLayout />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/profile" element={<Profile />} />
      </Route>
    </Routes>
  </MemoryRouter>)
}

function credentials() {
  const displayName = screen.queryByLabelText('Display name')
  if (displayName) fireEvent.change(displayName, { target: { value: 'Lee Casey' } })
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: session.user.email } })
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'Example!' } })
}

it('opens the profile after registration verification', async () => {
  mocks.session = null
  mocks.signUp.mockResolvedValue({ data: { session: null }, error: null })
  mocks.verifyOtp.mockImplementation(async () => {
    mocks.session = session
    mocks.publish()
    return { data: { session }, error: null }
  })
  show('/register')
  credentials()
  fireEvent.change(screen.getByLabelText('Confirm password'), { target: { value: 'Example!' } })
  fireEvent.click(screen.getByText(/Create account/))
  fireEvent.change(await screen.findByLabelText('Verification code'), { target: { value: '012345' } })
  fireEvent.click(screen.getByText('Verify account'))
  expect(await screen.findByRole('navigation', { name: 'Student navigation' })).toBeInTheDocument()
})

it('keeps normal login on the dashboard', async () => {
  mocks.session = null
  mocks.maybeSingle.mockResolvedValue({ data: fields, error: null })
  mocks.signInWithPassword.mockImplementation(async () => {
    mocks.session = session
    mocks.publish()
    return { data: { session }, error: null }
  })
  show('/login')
  credentials()
  fireEvent.click(screen.getByRole('button', { name: /^Log in/ }))
  expect(await screen.findByRole('heading', { name: /Hey, Casey!/ })).toBeInTheDocument()
})

it('loads and saves only user-editable data for the signed-in user', async () => {
  mocks.maybeSingle.mockResolvedValue({ data: { ...fields, avatar_path: null, cover_path: null }, error: null })
  show()
  expect(await screen.findByLabelText('Date of birth')).toHaveValue('29/02/2004')
  expect(screen.queryByLabelText('School or university')).not.toBeInTheDocument()
  expect(screen.queryByLabelText(/Education level/)).toBeNull()
  fireEvent.change(screen.getByLabelText('First name'), { target: { value: '  Minh  ' } })
  fireEvent.click(screen.getByText('Save profile'))
  expect(await screen.findByText('Profile saved')).toBeInTheDocument()
  expect(mocks.upsert).toHaveBeenCalledWith({ ...fields, display_name: 'Lee Minh', first_name: 'Minh', user_id: session.user.id, avatar_path: null, cover_path: null })
  expect(mocks.updateDisplayName).toHaveBeenCalledWith('Lee Minh')
})

it('validates both image inputs and keeps changes after a save failure', async () => {
  mocks.upsert.mockResolvedValue({ error: new Error('offline') })
  show()
  const field = await screen.findByLabelText('First name')
  for (const label of ['Add avatar', 'Add cover']) {
    fireEvent.change(screen.getByLabelText(label), { target: { files: [new File(['bad'], 'bad.svg', { type: 'image/svg+xml' })] } })
    expect(screen.getByRole('alert')).toHaveTextContent('5 MB')
  }
  fireEvent.change(field, { target: { value: 'Minh' } })
  fireEvent.change(screen.getByLabelText('Last name'), { target: { value: 'Lee' } })
  fireEvent.change(screen.getByLabelText('Date of birth'), { target: { value: '29022004' } })
  fireEvent.click(screen.getByText('Save and continue'))
  expect(await screen.findByText(/Could not save/)).toBeInTheDocument()
  expect(field).toHaveValue('Minh')
  expect(mocks.updateDisplayName).not.toHaveBeenCalled()
})

it('removes only the requested photo after the write succeeds', async () => {
  const previous = { ...fields, avatar_path: 'member-1/avatar-a.webp', cover_path: 'member-1/cover-b.webp' }
  const next = await saveProfile('member-1', fields, previous, { avatar: null })
  expect(next.cover_path).toBe(previous.cover_path)
  expect(next.avatar_path).toBeNull()
  expect(mocks.remove).toHaveBeenCalledWith([previous.avatar_path])
  expect(validPhoto(new File(['photo'], 'photo.png', { type: 'image/png' }))).toBe(true)
})

it('prevents overwriting an existing profile after a failed read', async () => {
  mocks.maybeSingle.mockResolvedValueOnce({ error: new Error('offline') })
  show()
  expect(await screen.findByRole('alert')).toHaveTextContent('couldn’t load')
  expect(screen.queryByText('Save profile')).toBeNull()
  fireEvent.click(screen.getByText('Try again'))
  await waitFor(() => expect(screen.getByText('Save and continue')).toBeEnabled())
})
function stubImages() {
  vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue({ width: 800, height: 600, close: vi.fn() }))
  const context = { drawImage: vi.fn() } as unknown as CanvasRenderingContext2D
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context)
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(callback => {
    callback(new Blob(['encoded'], { type: 'image/webp' }))
  })
  mocks.upload.mockResolvedValue({ error: null })
  return new File(['image'], 'sample.jpg', { type: 'image/jpeg' })
}

it('saves both images as WebP in the authenticated member folder', async () => {
  const file = stubImages()
  const saved = await saveProfile('member-1', fields, null, { avatar: file, cover: file })
  expect(mocks.upload).toHaveBeenCalledTimes(2)
  expect(saved.avatar_path).toMatch(/^member-1\/avatar-.*\.webp$/)
  expect(saved.cover_path).toMatch(/^member-1\/cover-.*\.webp$/)
  expect(mocks.upsert).toHaveBeenCalledWith({ user_id: 'member-1', ...saved })
})

it('cleans up new uploads without deleting previous photos if the database rejects a write', async () => {
  const file = stubImages()
  mocks.upsert.mockResolvedValue({ error: new Error('write failed') })
  const old = { ...fields, avatar_path: 'member-1/avatar-old.webp', cover_path: null }
  await expect(saveProfile('member-1', fields, old, { avatar: file, cover: file })).rejects.toThrow('write failed')
  const uploaded = mocks.upload.mock.calls.map(call => call[0])
  expect(uploaded).toHaveLength(2)
  expect(uploaded).not.toContain(old.avatar_path)
  expect(mocks.remove).toHaveBeenCalledWith(uploaded)
})


it('blocks direct dashboard access until the required fields are saved', async () => {
  show('/dashboard')
  const name = await screen.findByLabelText('First name')
  expect(screen.queryByRole('navigation')).toBeNull()
  expect(screen.queryByText('Skip for now')).toBeNull()
  expect(screen.queryByText(/Hey,/)).toBeNull()
  fireEvent.change(name, { target: { value: 'Minh' } })
  fireEvent.click(screen.getByText('Save and continue'))
  expect(mocks.upsert).not.toHaveBeenCalled()
  fireEvent.change(screen.getByLabelText('Last name'), { target: { value: 'Lee' } })
  fireEvent.change(screen.getByLabelText('Date of birth'), { target: { value: '29/02/2004' } })
  fireEvent.click(screen.getByText('Save and continue'))
  expect(await screen.findByRole('heading', { name: /Hey, Minh!/ })).toBeInTheDocument()
  expect(screen.getByRole('navigation')).toBeInTheDocument()
})

it('requires completion for an existing partial profile', async () => {
  mocks.maybeSingle.mockResolvedValue({ data: { ...fields, birth_date: null }, error: null })
  show('/dashboard')
  expect(await screen.findByLabelText('First name')).toHaveValue('Casey')
  expect(screen.queryByRole('navigation')).toBeNull()
})

it('uses the saved name and avatar for the greeting, header and sidebar', async () => {
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:avatar')
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
  mocks.download.mockResolvedValue({ data: new Blob(['pic']), error: null })
  mocks.maybeSingle.mockResolvedValue({ data: { ...fields, avatar_path: 'member-1/avatar-a.webp' }, error: null })
  show('/dashboard')
  expect(await screen.findByRole('heading', { name: /Hey, Casey!/ })).toBeInTheDocument()
  const link = screen.getByRole('link', { name: 'View profile for Lee Casey' })
  expect(link).toHaveAttribute('href', '/profile')
  await waitFor(() => expect(document.querySelectorAll('.student-avatar img[src="blob:avatar"]')).toHaveLength(3))
})

it('uses the saved given name for compound names and handles older Vietnamese names', () => {
  expect(profileNames(null, 'Nguyễn Văn Khánh')).toEqual({ first: 'Khánh', last: 'Nguyễn Văn' })
  expect(profileNames({ ...fields, first_name: 'Minh Anh', last_name: 'Trần', display_name: 'Trần Minh Anh' }))
    .toEqual({ first: 'Minh Anh', last: 'Trần' })
})

it('accepts leap days and rejects impossible dates and future birthdays', () => {
  expect(parseBirthday('29/02/2004')).toBe('2004-02-29')
  for (const invalid of ['29/02/2003', '31/04/2001', '10/10/2999', '00/01/2000', '01/01/20']) {
    expect(parseBirthday(invalid)).toBeNull()
  }
})

it('keeps calendar selection and numeric input in sync', async () => {
  show()
  const field = await screen.findByLabelText('Date of birth')
  const picker = screen.getByLabelText('Choose date from calendar')
  fireEvent.change(field, { target: { value: '31012000' } })
  expect(field).toHaveValue('31/01/2000')
  expect(picker).toHaveValue('2000-01-31')
  fireEvent.change(picker, { target: { value: '2001-03-12' } })
  expect(field).toHaveValue('12/03/2001')
  expect(screen.getByPlaceholderText('A')).toBeInTheDocument()
})

it('frames both landscape avatars and portrait covers without stretching', () => {
  expect(cropGeometry('avatar', 2, { zoom: 1, x: 1, y: 0.5 }).left).toBe(-1)
  const frame = cropGeometry('cover', 0.5, { zoom: 2, x: 0.5, y: 1 })
  expect(frame).toEqual({ width: 2, height: 16, left: -0.5, top: -15 })
})

it.each(['avatar', 'cover'])('previews and saves a new %s position without uploading the image again', async kind => {
  // jsdom does not implement native modal dialogs.
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: { configurable: true, value(this: HTMLDialogElement) { this.open = true } },
    close: { configurable: true, value(this: HTMLDialogElement) { this.open = false } },
  })
  vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:photo')
  vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
  mocks.download.mockResolvedValue({ data: new Blob(['pic']), error: null })
  const path = 'member-1/' + kind + '-a.webp'
  mocks.maybeSingle.mockResolvedValue({ data: { ...fields, [kind + '_path']: path }, error: null })
  show()
  fireEvent.click(await screen.findByRole('button', { name: 'Edit ' + kind }))
  const original = screen.getByAltText('Original photo')
  Object.defineProperties(original, { naturalWidth: { value: 800 }, naturalHeight: { value: 600 } })
  fireEvent.load(original)
  fireEvent.click(screen.getByText('View original'))
  expect(original).not.toHaveAttribute('hidden')
  fireEvent.click(screen.getByText('Show crop'))
  fireEvent.change(screen.getByLabelText('Zoom'), { target: { value: '2' } })
  fireEvent.change(screen.getByLabelText('Horizontal'), { target: { value: '0.25' } })
  fireEvent.click(screen.getByText('Apply'))
  fireEvent.click(screen.getByText('Save profile'))
  expect(await screen.findByText('Profile saved')).toBeInTheDocument()
  expect(mocks.upsert).toHaveBeenCalledWith(expect.objectContaining({
    [kind + '_path']: path, [kind + '_crop']: { zoom: 2, x: 0.25, y: 0.5 },
  }))
  expect(mocks.upload).not.toHaveBeenCalled()
})
