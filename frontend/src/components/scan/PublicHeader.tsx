import { Link } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'

// Header gọn cho trang quét công khai (khách và người đã đăng nhập)
export default function PublicHeader() {
  const { session } = useAuth()
  return (
    <header className="scan-header">
      <Link to="/" className="scan-brand">
        <span aria-hidden="true">🌱</span> Green Habit
      </Link>
      {session ? (
        <Link to="/dashboard" className="scan-header-link">Back to dashboard</Link>
      ) : (
        <Link to="/login" className="scan-header-link">Sign in</Link>
      )}
    </header>
  )
}
