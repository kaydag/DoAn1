import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  getAdminStats,
  getRecentActivities,
  getPendingSuggestions,
} from '../services/adminService'

import type {
  AdminStats,
  RecentActivity,
  Suggestion,
} from '../services/adminService'
import '../styles/AdminDashboard.css'

export default function AdminDashboard() {
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [activities, setActivities] = useState<RecentActivity[]>([])
  const [suggestions, setSuggestions] = useState<Suggestion[]>([])

  useEffect(() => {
    async function loadDashboardData() {
      const [statsData, activitiesData, suggestionsData] =
        await Promise.all([
          getAdminStats(),
          getRecentActivities(),
          getPendingSuggestions(),
        ])

      setStats(statsData)
      setActivities(activitiesData)
      setSuggestions(suggestionsData)
    }

    loadDashboardData()
  }, [])

  return (
    <div className="admin-dashboard">
      {/* Welcome section */}
      <section className="admin-welcome">
        <div>
          <h1>Welcome back, Administrator!</h1>
          <p>Here's what's happening with Green Habit today.</p>
        </div>

        <div className="admin-today">
          <span>📅</span>
          <span>
            {new Date().toLocaleDateString("en-US", {
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </span>
        </div>
      </section>

      {/* Statistics */}
      <section className="admin-stats">
        <div className="admin-stat-card">
          <div className="admin-stat-icon">👥</div>
          <p>Total Accounts</p>
          <h2>{stats?.totalAccounts.toLocaleString() ?? 'Loading...'}</h2>
          <span>Registered users</span>
        </div>

        <div className="admin-stat-card">
          <div className="admin-stat-icon">📚</div>
          <p>Learning Content</p>
          <h2>{stats?.totalLessons ?? 'Loading...'}</h2>
          <span>Published lessons</span>
        </div>

        <div className="admin-stat-card">
          <div className="admin-stat-icon">📰</div>
          <p>Resources & News</p>
          <h2>{stats?.totalResources ?? 'Loading...'}</h2>
          <span>Published resources</span>
        </div>

        <div className="admin-stat-card">
          <div className="admin-stat-icon">📝</div>
          <p>Quizzes</p>
          <h2>{stats?.totalQuizzes ?? 'Loading...'}</h2>
          <span>Available quizzes</span>
        </div>

        <div className="admin-stat-card">
          <div className="admin-stat-icon">🌱</div>
          <p>Green Actions</p>
          <h2>{stats?.totalGreenActions ?? 'Loading...'}</h2>
          <span>Available activities</span>
        </div>

        <div className="admin-stat-card">
          <div className="admin-stat-icon">💡</div>
          <p>Pending Suggestions</p>
          <h2>{stats?.pendingSuggestions ?? 'Loading...'}</h2>
          <span>Awaiting review</span>
        </div>
      </section>
      <section className="admin-dashboard-panels">

        {/* Recent Activity */}
        <div className="admin-panel">
          <div className="admin-panel-header">
            <div>
              <h2>Recent Activity</h2>
              <p>Latest activities from your users</p>
            </div>
            <span className="admin-panel-count">
              {activities.length} activities
            </span>
          </div>

          <div className="admin-activity-list">
            {activities.map((activity) => (
              <div className="admin-activity-item" key={activity.id}>
                <div className="admin-activity-avatar">
                  {activity.user.charAt(0)}
                </div>

                <div className="admin-activity-info">
                  <strong>{activity.user}</strong>
                  <p>{activity.action}: {activity.target}</p>
                </div>

                <span className="admin-activity-time">
                  {activity.time}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Pending Suggestions */}
        <div className="admin-panel">
          <div className="admin-panel-header">
            <div>
              <h2>Pending Suggestions</h2>
              <p>Suggestions waiting for your review</p>
            </div>
            <span className="admin-panel-count">
              {suggestions.length} pending
            </span>
          </div>

          <div className="admin-suggestion-list">
            {suggestions.map((suggestion) => (
              <div className="admin-suggestion-item" key={suggestion.id}>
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
            ))}
          </div>
        </div>

      </section>


      {/* Management Shortcuts */}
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
              <p>Review community submissions</p>
            </div>
            <span>→</span>
          </Link>
        </div>
      </section>

    </div>
  )
}
