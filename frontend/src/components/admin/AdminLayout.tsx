import { NavLink, Outlet, Link } from 'react-router-dom'
import '../../styles/AdminLayout.css'

export default function AdminLayout() {
  return (
    <div className="admin-layout">
      {/* Sidebar */}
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

          <NavLink to="/admin/learning" className="admin-nav-item">
            <span>▤</span> Learning Content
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

          <div className="admin-profile">
            <div className="admin-avatar">AD</div>
            <div>
              <strong>Administrator</strong>
              <small>Admin</small>
            </div>
          </div>
        </div>
      </aside>

      {/* Main content */}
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
    </div>
  )
}
