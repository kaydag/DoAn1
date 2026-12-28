import { Link } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'

export default function PublicHeader() {
  const { session, role } = useAuth()
  const dashboard = role === 'admin' ? '/admin' : '/dashboard'
  return (
    <header className="scan-header">
      <Link to="/" className="scan-brand">
        <span aria-hidden="true">🌱</span> Green Habit
      </Link>

      <Link to={session ? dashboard : '/login'} className="scan-header-link">
        {session ? 'Back to dashboard' : 'Sign in'}
      </Link>
    </header>
  )
}