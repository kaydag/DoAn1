import { Link } from 'react-router-dom'

// Header for the public scanner
export default function PublicHeader() {
  return (
    <header className="scan-header">
      <Link to="/" className="scan-brand">
        <span aria-hidden="true">🌱</span> Green Habit
      </Link>

      <Link to="/" className="scan-header-link">
        Back to home
      </Link>
    </header>
  )
}