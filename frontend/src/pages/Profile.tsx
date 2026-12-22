import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useOutletContext } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { usePhoto, type ProfileContext } from '../components/useProfileDetails'
import { profileNames, isProfileComplete, saveProfile, validPhoto, type PhotoKind, type PhotoChanges } from '../services/profileService'
import PhotoEditor, { FramedPhoto, type EditPhoto } from '../components/PhotoEditor'
import { formatBirthday, localToday, maskBirthday, parseBirthday } from '../lib/birthday'
import './Profile.css'

export default function Profile() {
  const context = useOutletContext<ProfileContext>()
  if (context.status === 'loading') return <p className="gh-profile" role="status">Loading your profile…</p>
  if (context.status === 'error') return (
    <section className="gh-profile">
      <h1>My profile</h1>
      <p role="alert">We couldn’t load your profile. Please try again.</p>
      <button onClick={context.retry}>Try again</button> <Link to="/dashboard">Go to dashboard</Link>
    </section>
  )
  return <ProfileForm key={context.userId} {...context} />
}

function ProfileForm({ userId, details, setDetails, avatar, setup }: ProfileContext) {
  const { profile, session, updateDisplayName } = useAuth()
  const navigate = useNavigate()
  const initial = profileNames(details, profile?.display_name ?? '')
  const [firstName, setFirstName] = useState(initial.first)
  const [lastName, setLastName] = useState(initial.last)
  const name = [lastName.trim(), firstName.trim()].filter(Boolean).join(' ')
  const [birthday, setBirthday] = useState(formatBirthday(details?.birth_date))
  const [edit, setEdit] = useState<EditPhoto | null>(null)
  const [crops, setCrops] = useState({ avatar: details?.avatar_crop ?? null, cover: details?.cover_crop ?? null })
  const [changes, setChanges] = useState<PhotoChanges>({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)
  const newAvatar = usePhoto(changes.avatar ?? null)
  const portrait = changes.avatar === undefined ? avatar : newAvatar
  const cover = usePhoto(changes.cover === undefined ? details?.cover_path ?? null : changes.cover)
  const initials = (lastName.trim().charAt(0) + firstName.trim().charAt(0)).toUpperCase() || 'GH'

  function changePhoto(kind: PhotoKind, file: File | null) {
    setSaved(false)
    if (file && !validPhoto(file)) {
      setError('Choose a JPG, PNG or WebP image up to 5 MB.')
      return
    }
    setError('')
    if (file) {
      setEdit({ kind, file })
    } else {
      setCrops(current => ({ ...current, [kind]: null }))
      setChanges(current => ({ ...current, [kind]: null }))
    }
  }

  function photoControls(kind: PhotoKind) {
    const url = kind === 'avatar' ? portrait : cover
    const exists = changes[kind] === undefined ? details?.[`${kind}_path`] : changes[kind]
    return (
      <div className="gh-photo-actions">
        <label>
          {exists ? 'Change' : 'Add'} {kind}
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={event => {
            const file = event.target.files?.[0]
            if (file) changePhoto(kind, file)
            event.target.value = ''
          }} />
        </label>
        {url && <button type="button" aria-label={`Edit ${kind}`} onClick={() => setEdit({ kind, url, crop: crops[kind] })}>Edit</button>}
        {exists && <button type="button" aria-label={`Remove ${kind}`} onClick={() => changePhoto(kind, null)}>Remove</button>}
      </div>
    )
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    if (!firstName.trim() || !lastName.trim()) {
      setError('Enter both your first and last name.')
      return
    }
    if (name.length > 100) {
      setError('Your combined name must be 100 characters or fewer.')
      return
    }
    const form = new FormData(event.currentTarget)
    const value = (key: string) => String(form.get(key) ?? '').trim()
    const fields = {
      display_name: name, first_name: firstName.trim(), last_name: lastName.trim(),
      birth_date: parseBirthday(birthday),
      avatar_crop: crops.avatar, cover_crop: crops.cover,
      address: value('address'), bio: value('bio'),
    }
    if (!isProfileComplete(fields)) {
      setError('Enter a valid date of birth in dd/mm/yyyy format, from 1900 to today.')
      return
    }
    setBusy(true)
    setSaved(false)
    setError('')
    try {
      const next = await saveProfile(userId, fields, details, changes)
      setDetails(next)
      updateDisplayName(next.display_name)
      if (setup) {
        navigate('/dashboard', { replace: true })
        return
      }
      setFirstName(firstName.trim())
      setLastName(lastName.trim())
      setChanges({})
      setSaved(true)
    } catch {
      setError('Could not save your profile. Check your connection and images, then try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="gh-profile">
      <h1>{setup ? 'Welcome to Green Habit' : 'My profile'}</h1>
      <p>{setup ? 'Enter your first name, last name and date of birth to continue. Everything else is optional.' : 'Update your photos and personal information.'}</p>
      <form onSubmit={submit} onChange={() => setSaved(false)}>
        <fieldset disabled={busy}>
          <div className="gh-cover">
            {cover && <FramedPhoto kind="cover" src={cover} crop={crops.cover} alt="Profile cover" />}
          </div>
          <div className="gh-cover-controls">{photoControls('cover')}</div>
          <div className="gh-identity">
            <div className="gh-portrait">{portrait ? <FramedPhoto kind="avatar" src={portrait} crop={crops.avatar} alt="Avatar" /> : initials}</div>
            <div>
              <h2>{name.trim() || 'Your name'}</h2>
              <p>{session?.user.email}</p>
            </div>
            {photoControls('avatar')}
          </div>
          <p className="gh-image-note">JPG, PNG or WebP · Up to 5 MB per image</p>
          {(portrait === '' || cover === '') && <p role="alert">An image could not be loaded. Try replacing it.</p>}
          <div className="gh-fields">
            <label>First name<input required maxLength={98} autoComplete="given-name" placeholder="A" value={firstName} onChange={e => setFirstName(e.target.value)} /></label>
            <label>Last name<input required maxLength={98} autoComplete="family-name" placeholder="Nguyễn Văn" value={lastName} onChange={e => setLastName(e.target.value)} /></label>
            <div className="gh-birthday">
              <label htmlFor="birthday">Date of birth</label>
              <div>
                <input id="birthday" required autoComplete="bday" inputMode="numeric" placeholder="dd/mm/yyyy"
                  value={birthday} onChange={e => setBirthday(maskBirthday(e.target.value))} />
                <label className="gh-calendar">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                    <rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4m8-4v4M7 14h3m4 0h3m-10 3h3" />
                  </svg>
                  <input aria-label="Choose date from calendar" type="date" min="1900-01-01" max={localToday()}
                    value={parseBirthday(birthday) ?? ''}
                    onClick={e => { if (e.currentTarget.showPicker) { try { e.currentTarget.showPicker() } catch { /* native picker */ } } }}
                    onChange={e => setBirthday(formatBirthday(e.target.value))} />
                </label>
              </div>
            </div>
            <label>Address<input name="address" maxLength={250} autoComplete="street-address" defaultValue={details?.address} /></label>
            <label className="gh-wide">About me<textarea rows={3} name="bio" maxLength={500} placeholder="What green habits are you working on?" defaultValue={details?.bio} /></label>
          </div>
          {error && <p role="alert">{error}</p>}
          <footer>
            {saved && <span role="status">Profile saved</span>}
            {!setup && <Link to="/dashboard">Go to dashboard</Link>}
            <button className="gh-save" type="submit">{busy ? 'Saving…' : setup ? 'Save and continue' : 'Save profile'}</button>
          </footer>
        </fieldset>
      </form>
      {edit && <PhotoEditor edit={edit} cancel={() => setEdit(null)} apply={crop => {
        if (edit.file) setChanges(current => ({ ...current, [edit.kind]: edit.file }))
        setCrops(current => ({ ...current, [edit.kind]: crop }))
        setSaved(false)
        setEdit(null)
      }} />}
    </main>
  )
}
