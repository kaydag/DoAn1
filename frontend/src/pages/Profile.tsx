
import { useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { updateStudentDisplayName } from '../services/studentService'
import '../styles/Profile.css'

export default function Profile() {
  const { session, profile, loading, refreshProfile } = useAuth()

  const [displayName, setDisplayName] = useState(
    profile?.display_name ?? '',
  )
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const currentName = profile?.display_name?.trim() || 'Student'

  const initials =
    currentName
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('') || 'S'

  const points = (profile?.total_points ?? 0).toLocaleString()

  const memberSince = profile?.created_at
    ? new Date(profile.created_at).toLocaleDateString('en-US', {
        month: 'long',
        year: 'numeric',
      })
    : 'Not available'

  function startEditing() {
    setDisplayName(profile?.display_name ?? '')
    setError('')
    setSuccess('')
    setEditing(true)
  }

  function cancelEditing() {
    setDisplayName(profile?.display_name ?? '')
    setError('')
    setEditing(false)
  }

  async function handleSave() {
    const trimmedName = displayName.trim()

    if (trimmedName.length < 2) {
      setError('Your display name must contain at least 2 characters.')
      return
    }

    if (trimmedName.length > 40) {
      setError('Your display name cannot exceed 40 characters.')
      return
    }

    if (trimmedName === currentName) {
      setEditing(false)
      return
    }

    setSaving(true)
    setError('')
    setSuccess('')

    try {
      await updateStudentDisplayName(trimmedName)
      await refreshProfile()

      setDisplayName(trimmedName)
      setEditing(false)
      setSuccess('Your display name has been updated.')
    } catch (err) {
      console.error('Failed to update display name:', err)
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to update your display name. Please try again.',
      )
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="profile-page">
        <div className="profile-state">Loading your profile...</div>
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="profile-page">
        <div className="profile-state profile-error">
          Unable to load your profile. Please try again later.
        </div>
      </div>
    )
  }

  return (
    <div className="profile-page">
      <section className="profile-header">
        <div>
          <span className="profile-eyebrow">YOUR ACCOUNT</span>
          <h1>My Profile</h1>
          <p>Manage your personal information and view your progress.</p>
        </div>

        <div className="profile-header-icon">♙</div>
      </section>

      <section className="profile-card">
        <div className="profile-identity">
          <div className="profile-avatar">{initials}</div>

          <div className="profile-identity-info">
            <h2>{currentName}</h2>
            <span className="profile-role-badge">Student</span>
          </div>
        </div>

        <div className="profile-divider" />

        <div className="profile-details-heading">
          <div>
            <h3>Personal information</h3>
            <p>Your account details and contact information.</p>
          </div>

          {!editing && (
            <button
              type="button"
              className="profile-edit-button"
              onClick={startEditing}
            >
              Edit name
            </button>
          )}
        </div>

        {editing ? (
          <div className="profile-edit-form">
            <label htmlFor="profile-display-name">Display name</label>

            <input
              id="profile-display-name"
              type="text"
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              maxLength={40}
              placeholder="Enter your display name"
              disabled={saving}
            />

            <span className="profile-input-hint">
              This name will appear on your profile and leaderboard.
            </span>

            {error && (
              <p className="profile-message profile-message-error">
                {error}
              </p>
            )}

            <div className="profile-form-actions">
              <button
                type="button"
                className="profile-cancel-button"
                onClick={cancelEditing}
                disabled={saving}
              >
                Cancel
              </button>

              <button
                type="button"
                className="profile-save-button"
                onClick={handleSave}
                disabled={saving}
              >
                {saving ? 'Saving...' : 'Save changes'}
              </button>
            </div>
          </div>
        ) : (
          <div className="profile-information-grid">
            <div className="profile-information-item">
              <span>Email address</span>
              <strong>{session?.user.email || 'Not available'}</strong>
            </div>

            <div className="profile-information-item">
              <span>Display name</span>
              <strong>{currentName}</strong>
            </div>

            <div className="profile-information-item">
              <span>Account type</span>
              <strong>Student</strong>
            </div>

            <div className="profile-information-item">
              <span>Member since</span>
              <strong>{memberSince}</strong>
            </div>
          </div>
        )}

        {success && !editing && (
          <p className="profile-message profile-message-success">
            {success}
          </p>
        )}
      </section>

      <section className="profile-points-card">
        <div className="profile-points-icon">✧</div>

        <div>
          <span>Total points earned</span>
          <strong>{points} pts</strong>
          <p>Keep learning and completing green actions to earn more.</p>
        </div>
      </section>
    </div>
  )
}
