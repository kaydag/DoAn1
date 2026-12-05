
import { useState } from 'react'
import { NavLink, Outlet, Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { supabase } from '../../lib/supabase'
import '../../styles/StudentLayout.css'

const navigationItems = [
  { label: 'Dashboard', path: '/dashboard', icon: '▦', end: true },
  { label: 'Learning Content', path: '/learn', icon: '▤', end: false },
  { label: 'Resources and News', path: '/resources-news', icon: '▧', end: false },
  { label: 'Quizzes', path: '/quizzes', icon: 'ⓘ', end: false },
  { label: 'Green Actions', path: '/green-actions', icon: '♧', end: false },
  { label: 'Suggestions', path: '/suggestions', icon: '▱', end: false },
]

export default function StudentLayout() {
  const { profile } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const [logoutError, setLogoutError] = useState('')

  const displayName = profile?.display_name?.trim() || 'Student'
  const points = (profile?.total_points ?? 0).toLocaleString()

  const initials =
    displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('') || 'S'

  const currentPage =
    navigationItems.find((item) =>
      item.end
        ? location.pathname === item.path
        : location.pathname.startsWith(item.path),
    )?.label ?? 'My Green Habit'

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
          <button
            type="button"
            className="student-nav-item student-logout-button"
            onClick={() => {
              setLogoutError('')
              setShowLogoutConfirm(true)
            }}
          >
            <span className="student-nav-icon" aria-hidden="true">↪</span>
            Log out
          </button>

          <div className="student-user">
            <span className="student-avatar">{initials}</span>
            <div className="student-user-info">
              <strong>{displayName}</strong>
              <span>Green Habit learner</span>
            </div>
          </div>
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
            <span className="student-avatar student-top-avatar">
              {initials}
            </span>
          </div>
        </header>

        <div className="student-page-content">
          <Outlet />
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
