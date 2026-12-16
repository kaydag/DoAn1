
import { useState } from 'react'
import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import '../../styles/AdminLayout.css'

export default function AdminLayout() {
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  const navigate = useNavigate()

  async function handleLogout() {
    setLoggingOut(true)

    const { error } = await supabase.auth.signOut()

    setLoggingOut(false)

    if (error) {
      alert("Couldn't log out. Please try again.")
      console.error(error.message)
      return
    }

    setShowLogoutConfirm(false)
    navigate('/login', { replace: true })
  }

  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">
        <Link to="/" className="admin-brand">
          <span className="admin-brand-icon">🌱</span>
          <span>Green Habit</span>
        </Link>

        <div className="admin-workspace">
          <span className="workspace-icon">⚙</span>
          <div>
            <strong>Admin Workspace</strong>
            <small>Management Portal</small>
          </div>
        </div>

        <nav className="admin-nav">
          <p className="admin-nav-label">MENU</p>

          <NavLink to="/admin" end className={({ isActive }) =>
            `admin-nav-item ${isActive ? 'active' : ''}`
          }>
            <span>▦</span> Dashboard
          </NavLink>

          <p className="admin-nav-label">MANAGEMENT</p>

          <NavLink to="/admin/accounts" className="admin-nav-item">
            <span>♙</span> Accounts
          </NavLink>

          <NavLink to="/admin/learning" end className="admin-nav-item">
            <span>▤</span> Learning Content
          </NavLink>

          <NavLink to="/admin/learning/topics" className="admin-nav-item">
            <span>◈</span> Topics
          </NavLink>

          <NavLink to="/admin/resources" className="admin-nav-item">
            <span>▧</span> Resources & News
          </NavLink>

          <NavLink to="/admin/quizzes" className="admin-nav-item">
            <span>☷</span> Quizzes
          </NavLink>

          <NavLink to="/admin/green-actions" className="admin-nav-item">
            <span>♧</span> Green Actions
          </NavLink>

          <NavLink to="/admin/suggestions" className="admin-nav-item">
            <span>✉</span> Suggestions
          </NavLink>
        </nav>

        <div className="admin-sidebar-bottom">
          <Link to="/" className="admin-back-link">
            ← Back to Green Habit
          </Link>

          <button
            type="button"
            className="admin-logout-button"
            onClick={() => setShowLogoutConfirm(true)}
          >
            <span>↪</span> Log out
          </button>

          <div className="admin-profile">
            <div className="admin-avatar">AD</div>
            <div>
              <strong>Administrator</strong>
              <small>Admin</small>
            </div>
          </div>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div className="admin-breadcrumb">
            Green Habit <span>/</span> <strong>Admin</strong>
          </div>

          <span className="admin-role-badge">ADMIN</span>
        </header>

        <div className="admin-page-content">
          <Outlet />
        </div>
      </main>

      {/* Logout confirmation */}
      {showLogoutConfirm && (
        <div className="admin-logout-overlay">
          <div
            className="admin-logout-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-logout-title"
          >
            <div className="admin-logout-icon">🌱</div>

            <h2 id="admin-logout-title">Leaving so soon?</h2>

            <p>
              Are you sure you want to log out of Green Habit?
              Your work will be here when you return.
            </p>

            <div className="admin-logout-actions">
              <button
                type="button"
                className="admin-logout-cancel"
                onClick={() => setShowLogoutConfirm(false)}
                disabled={loggingOut}
              >
                Stay here
              </button>

              <button
                type="button"
                className="admin-logout-confirm"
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
