
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  getAdminStats,
  getPendingSuggestions,
} from '../services/adminService'

import type {
  AdminStats,
  Suggestion,
} from '../services/adminService'

import '../styles/AdminDashboard.css'

const statCards = [
  {
    key: 'totalAccounts',
    label: 'Total Accounts',
    description: 'Registered users',
    icon: '👥',
  },
  {
    key: 'totalLessons',
    label: 'Learning Content',
    description: 'Published lessons',
    icon: '📚',
  },
  {
    key: 'totalResources',
    label: 'Resources & News',
    description: 'Published resources',
    icon: '📰',
  },
  {
    key: 'totalQuizzes',
    label: 'Quizzes',
    description: 'Available quizzes',
    icon: '📝',
  },
  {
    key: 'totalGreenActions',
    label: 'Green Actions',
    description: 'Available activities',
    icon: '🌱',
  },
  {
    key: 'pendingSuggestions',
    label: 'Pending Suggestions',
    description: 'Awaiting review',
    icon: '💡',
  },
] as const

export default function AdminDashboard() {
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [suggestions, setSuggestions] = useState<Suggestion[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadDashboardData = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const [statsData, suggestionsData] = await Promise.all([
        getAdminStats(),
        getPendingSuggestions(),
      ])

      setStats(statsData)
      setSuggestions(suggestionsData)
    } catch (err) {
      console.error('Failed to load admin dashboard:', err)
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load dashboard data.',
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadDashboardData()
  }, [loadDashboardData])

  const today = new Date().toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })

  return (
    <div className="admin-dashboard">
      <section className="admin-welcome">
        <div>
          <h1>Welcome back, Administrator!</h1>
          <p>Here's what's happening with Green Habit today.</p>
        </div>

        <div className="admin-today">
          <span>📅</span>
          <span>{today}</span>
        </div>
      </section>

      {error && (
        <div className="admin-dashboard-error" role="alert">
          <span>{error}</span>
          <button onClick={loadDashboardData}>
            Try again
          </button>
        </div>
      )}

      <section className="admin-stats">
        {statCards.map((card) => {
          const value = stats
            ? stats[card.key].toLocaleString()
            : '—'

          return (
            <div className="admin-stat-card" key={card.key}>
              <div className="admin-stat-icon">{card.icon}</div>
              <p>{card.label}</p>
              <h2>
                {loading && !stats ? '...' : value}
              </h2>
              <span>{card.description}</span>
            </div>
          )
        })}
      </section>

      <section className="admin-dashboard-panels">
        <div className="admin-panel admin-suggestions-panel">
          <div className="admin-panel-header">
            <div>
              <h2>Pending Suggestions</h2>
              <p>Suggestions waiting for your review</p>
            </div>

            <span className="admin-panel-count">
              {loading ? 'Loading...' : `${suggestions.length} pending`}
            </span>
          </div>

          <div className="admin-suggestion-list">
            {loading ? (
              <div className="admin-dashboard-empty">
                Loading suggestions...
              </div>
            ) : suggestions.length === 0 ? (
              <div className="admin-dashboard-empty">
                <span>✨</span>
                <strong>You're all caught up!</strong>
                <p>There are no pending suggestions to review.</p>
              </div>
            ) : (
              suggestions.map((suggestion) => (
                <div
                  className="admin-suggestion-item"
                  key={suggestion.id}
                >
                  <div className="admin-suggestion-info">
                    <strong>{suggestion.title}</strong>
                    <p>
                      By {suggestion.submittedBy} · {suggestion.category}
                    </p>
                  </div>

                  <span className="admin-suggestion-date">
                    {suggestion.date}
                  </span>
                </div>
              ))
            )}
          </div>

          <Link
            to="/admin/suggestions"
            className="admin-panel-link"
          >
            Review all suggestions →
          </Link>
        </div>
      </section>

      <section className="admin-shortcuts">
        <div className="admin-section-heading">
          <div>
            <h2>Quick Management</h2>
            <p>Quick access to your management tools</p>
          </div>
        </div>

        <div className="admin-shortcut-grid">
          <Link to="/admin/accounts" className="admin-shortcut-card">
            <div className="admin-shortcut-icon">👥</div>
            <div>
              <h3>Manage Accounts</h3>
              <p>View and manage registered users</p>
            </div>
            <span>→</span>
          </Link>

          <Link to="/admin/learning" className="admin-shortcut-card">
            <div className="admin-shortcut-icon">📚</div>
            <div>
              <h3>Learning Content</h3>
              <p>Create and edit educational lessons</p>
            </div>
            <span>→</span>
          </Link>

          <Link to="/admin/green-actions" className="admin-shortcut-card">
            <div className="admin-shortcut-icon">🌱</div>
            <div>
              <h3>Green Actions</h3>
              <p>Manage green activities</p>
            </div>
            <span>→</span>
          </Link>

          <Link to="/admin/suggestions" className="admin-shortcut-card">
            <div className="admin-shortcut-icon">💡</div>
            <div>
              <h3>Review Suggestions</h3>
              <p>Review submitted suggestions</p>
            </div>
            <span>→</span>
          </Link>
        </div>
      </section>
    </div>
  )
}
