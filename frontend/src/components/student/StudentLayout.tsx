import { FramedPhoto } from '../PhotoEditor'

import { useProfileDetails } from '../useProfileDetails'
import { useState } from 'react'
import { isProfileComplete, profileNames } from '../../services/profileService'
import { Navigate, NavLink, Outlet, Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'
import '../../styles/StudentLayout.css'

const navigationItems = [
  { label: 'Dashboard', path: '/dashboard', icon: '▦', end: true },
  { label: 'Learning Content', path: '/learn', icon: '▤', end: false },
  { label: 'Resources', path: '/resources-news', icon: '▧', end: false },
  { label: 'Quizzes', path: '/quizzes', icon: 'ⓘ', end: false },
  { label: 'My Quizzes', path: '/my-quizzes', icon: '✎', end: false },
  { label: 'Green Actions', path: '/green-actions', icon: '♧', end: false },
  { label: 'Scan a product', path: '/scan', icon: '⌁', end: false },
  { label: 'Leaderboard', path: '/leaderboard', icon: '♛', end: false },
  { label: 'Suggestions', path: '/suggestions', icon: '▱', end: false },
]

export default function StudentLayout() {
  const { session } = useAuth()
  return session ? <StudentWorkspace key={session.user.id} userId={session.user.id} /> : null
}

function StudentWorkspace({ userId }: { userId: string }) {
  const { profile, role } = useAuth()
  const personal = useProfileDetails(userId)
  const location = useLocation()
  const navigate = useNavigate()

  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const [logoutError, setLogoutError] = useState('')

  const displayName = personal.details?.display_name.trim() || profile?.display_name?.trim() || 'Learner'
  const points = (profile?.total_points ?? 0).toLocaleString()

  const { first, last } = profileNames(personal.details, displayName)
  const initials = (last.charAt(0) + first.charAt(0)).toUpperCase() || 'S'

  const avatarContent = personal.avatar ? <FramedPhoto kind="avatar" src={personal.avatar} crop={personal.details?.avatar_crop} alt="" /> : initials

  const currentPage =
    navigationItems.find((item) =>
      item.end
        ? location.pathname === item.path
        : location.pathname.startsWith(item.path),
    )?.label ??
    ({
      '/profile': 'My Profile',
      '/settings': 'Settings',
    }[location.pathname] || 'My Green Habit')

  async function handleLogout() {
    setLoggingOut(true)
    setLogoutError('')

    const { error } = await supabase.auth.signOut()

    if (error) {
      setLogoutError(error.message)
      setLoggingOut(false)
      return
    }

    setShowLogoutConfirm(false)
    navigate('/login', { replace: true })
  }

  if (role !== 'admin' && (personal.status !== 'ready' || !isProfileComplete(personal.details))) {
    if (personal.status === 'ready' && location.pathname !== '/profile') {
      return <Navigate to="/profile" replace />
    }
    return (
      <div className="profile-setup">
        <header>
          <strong>Green Habit</strong>
          <button type="button" onClick={handleLogout} disabled={loggingOut}>Log out</button>
        </header>
        {logoutError && <p role="alert">{logoutError}</p>}
        {personal.status === 'loading' ? <p role="status">Loading your profile…</p> :
          personal.status === 'error' ? (
            <section>
              <p role="alert">We couldn’t load your profile. Please try again.</p>
              <button type="button" onClick={personal.retry}>Try again</button>
            </section>
          ) : <Outlet context={{ ...personal, setup: true }} />}
      </div>
    )
  }

  return (
    <div className="student-layout">
      <aside className="student-sidebar">
        <Link to="/" className="student-brand">
          <span className="student-brand-icon">🌱</span>
          <span>Green Habit</span>
        </Link>

        <div className="student-workspace-label">
          <span className="student-workspace-icon">♙</span>
          <span>Student workspace</span>
        </div>

        <nav className="student-nav" aria-label="Student navigation">
          {navigationItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.end}
              className={({ isActive }) =>
                `student-nav-item${isActive ? ' active' : ''}`
              }
            >
              <span className="student-nav-icon" aria-hidden="true">
                {item.icon}
              </span>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="student-sidebar-bottom">
          <NavLink
            to="/settings"
            className={({ isActive }) =>
              `student-nav-item${isActive ? ' active' : ''}`
            }
          >
            <span className="student-nav-icon" aria-hidden="true">
              ⚙
            </span>
            Settings
          </NavLink>

          <button
            type="button"
            className="student-nav-item student-logout-button"
            onClick={() => {
              setLogoutError('')
              setShowLogoutConfirm(true)
            }}
          >
            <span className="student-nav-icon" aria-hidden="true">
              ↪
            </span>
            Log out
          </button>

          <Link to="/profile" className="student-user">
            <span className="student-avatar">{avatarContent}</span>
            <div className="student-user-info">
              <strong>{displayName}</strong>
              <span>Green Habit learner</span>
            </div>
          </Link>
        </div>
      </aside>

      <div className="student-main">
        <header className="student-topbar">
          <div className="student-breadcrumb">
            <span>Student workspace</span>
            <span className="student-breadcrumb-arrow">›</span>
            <strong>{currentPage}</strong>
          </div>

          <div className="student-topbar-stats">
            <span className="student-points-pill">✧ {points} pts</span>
            <Link
              to="/profile"
              className="student-top-avatar-link"
              aria-label="Open my profile"
              title="My Profile"
            >
              <span className="student-avatar student-top-avatar">
                {avatarContent}
              </span>
            </Link>
          </div>
        </header>

        <div className="student-page-content">
          <Outlet context={{ ...personal, displayName, firstName: first, avatarContent }} />
        </div>
      </div>

      {showLogoutConfirm && (
        <div
          className="student-logout-overlay"
          onClick={() => {
            if (!loggingOut) setShowLogoutConfirm(false)
          }}
        >
          <div
            className="student-logout-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="student-logout-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="student-logout-icon">🌱</div>

            <h2 id="student-logout-title">Leaving so soon?</h2>

            <p>
              Are you sure you want to log out of Green Habit?
              Your little green journey will be here when you return.
            </p>

            {logoutError && (
              <p className="student-logout-error">{logoutError}</p>
            )}

            <div className="student-logout-actions">
              <button
                type="button"
                className="student-logout-cancel"
                onClick={() => setShowLogoutConfirm(false)}
                disabled={loggingOut}
              >
                Stay here
              </button>

              <button
                type="button"
                className="student-logout-confirm"
                onClick={handleLogout}
                disabled={loggingOut}
              >
                {loggingOut ? 'Logging out...' : 'Yes, log out'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
