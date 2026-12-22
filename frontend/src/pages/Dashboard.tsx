import { useEffect, useState, type ReactNode } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import {
  getDashboardPageData,
  type DashboardPageData,
} from '../services/dashboardService'
import './Dashboard.css'

export default function Dashboard() {
  const { profile } = useAuth()
  const { displayName, firstName, avatarContent } = useOutletContext<{ displayName: string; firstName: string; avatarContent: ReactNode }>()

  const [dashboard, setDashboard] = useState<DashboardPageData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    getDashboardPageData()
      .then(data => {
        if (active) setDashboard(data)
      })
      .catch(err => {
        if (!active) return
        console.error('Failed to load dashboard:', err)
        setError('Unable to load your dashboard. Please try again.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [attempt])

  if (loading) {
    return (
      <main className="dashboard-content">
        <p className="dashboard-state-message">
          Loading your dashboard...
        </p>
      </main>
    )
  }

  if (error || !dashboard) {
    return (
      <main className="dashboard-content">
        <div className="dashboard-state-card">
          <p role="alert">
            {error ?? 'Dashboard data is unavailable.'}
          </p>

          <button
            type="button"
            onClick={() => {
              setLoading(true)
              setError(null)
              setAttempt(current => current + 1)
            }}
          >
            Try again
          </button>
        </div>
      </main>
    )
  }

  const totalPoints = profile?.total_points ?? 0

  const progress = dashboard.totalLessons > 0
    ? Math.round(
        (dashboard.completedLessons / dashboard.totalLessons) * 100
      )
    : 0

  const continueLearning = dashboard.continueLearning
  const greenActionsToday = dashboard.greenActionsToday

  return (
    <main className="dashboard-content">
      {/* Welcome */}
      <section className="welcome-row">
        <div className="welcome-identity">
          <Link to="/profile" className="student-avatar welcome-avatar" aria-label={`View profile for ${displayName}`}>
            {avatarContent}
          </Link>
          <div>
            <p className="handwritten-label">
              YOUR LITTLE GREEN JOURNEY
            </p>

            <h1>
              Hey, {firstName}! <span aria-hidden="true">☀</span>
            </h1>

            <p className="welcome-subtitle">
              Ready to grow a little more today?
            </p>
          </div>
        </div>
      </section>

      {/* Main statistics */}
      <section className="stats-grid" aria-label="Your progress">
        <article className="stat-card stat-points">
          <span className="stat-doodle" aria-hidden="true">✧</span>
          <p>Total points</p>
          <h2>{totalPoints.toLocaleString()}</h2>
          <small>Your points earned so far</small>
        </article>

        <article className="stat-card stat-lessons">
          <span className="stat-doodle" aria-hidden="true">📚</span>
          <p>Lessons completed</p>
          <h2>{dashboard.completedLessons}</h2>
          <small>
            Out of {dashboard.totalLessons} published lessons
          </small>
        </article>

        <article className="stat-card stat-progress">
          <span className="stat-doodle" aria-hidden="true">✿</span>
          <p>Learning progress</p>
          <h2>{progress}%</h2>

          <div
            className="mini-progress"
            role="progressbar"
            aria-label="Overall learning progress"
            aria-valuenow={progress}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <span style={{ width: `${progress}%` }} />
          </div>

          <small>Across all available topics</small>
        </article>
      </section>

      {/* Main actions */}
      <section className="dashboard-feature-grid">
        <article className="lesson-card">
          <div className="lesson-copy">
            <span className="section-kicker">
              YOUR LEARNING JOURNEY
            </span>

            {continueLearning ? (
              <>
                <h2>{continueLearning.lessonTitle}</h2>

                <p>
                  {continueLearning.description ||
                    'Continue learning and discover something new.'}
                </p>

                <div className="lesson-meta">
                  <span>{continueLearning.topicTitle}</span>
                  <span>·</span>
                  <span>
                    {continueLearning.estimatedMinutes} min
                  </span>
                  <span>·</span>
                  <span>
                    {continueLearning.status === 'in_progress'
                      ? 'In progress'
                      : 'Ready to start'}
                  </span>
                </div>

                <Link
                  className="primary-action"
                  to={`/learn/${continueLearning.topicId}`}
                >
                  Continue learning <span aria-hidden="true">→</span>
                </Link>
              </>
            ) : (
              <>
                <h2>Keep growing your knowledge.</h2>

                <p>
                  Explore your learning topics and choose a lesson
                  to continue your journey.
                </p>

                <Link className="primary-action" to="/learn">
                  Explore learning topics
                  <span aria-hidden="true">→</span>
                </Link>
              </>
            )}
          </div>

          <div className="lesson-art">
            <img
              src="/green-habit-hero.png"
              alt="A green neighborhood and sustainable living"
            />
          </div>

          <span className="card-leaf" aria-hidden="true">✿</span>
        </article>

        <article className="daily-action-card">
          <span className="action-illustration" aria-hidden="true">♧</span>

          <p className="section-kicker">GREEN ACTIONS</p>

          <h2>Small actions make a difference.</h2>

          {greenActionsToday ? (
            <p>
              You've completed {greenActionsToday.completedCount}{' '}
              {greenActionsToday.completedCount === 1
                ? 'action'
                : 'actions'} today. Keep it up!
            </p>
          ) : (
            <p>
              Discover simple actions you can take to make everyday
              living a little greener.
            </p>
          )}

          <Link className="secondary-action" to="/green-actions">
            View green actions →
          </Link>

          <span className="action-decoration" aria-hidden="true">✿</span>
        </article>
      </section>

      {/* Topic progress */}
      <section className="topics-card">
        <div className="section-heading">
          <div>
            <span className="section-kicker">YOUR PROGRESS</span>
            <h2>Learning topics</h2>
          </div>

          <Link to="/learn">View all topics →</Link>
        </div>

        {dashboard.topics.length === 0 ? (
          <div className="topics-empty-state">
            <h3>No learning topics available yet</h3>
            <p>
              New learning content will appear here when it becomes
              available.
            </p>
          </div>
        ) : (
          <div className="topic-progress-list">
            {dashboard.topics.slice(0, 4).map(topic => {
              const topicProgress = topic.totalLessons > 0
                ? Math.round(
                    (topic.completedLessons / topic.totalLessons) * 100
                  )
                : 0

              return (
                <Link
                  className="topic-progress-item"
                  to={`/learn/${topic.id}`}
                  key={topic.id}
                >
                  <div className="topic-progress-copy">
                    <strong>{topic.title}</strong>

                    <small>
                      {topic.completedLessons} of {topic.totalLessons} lessons
                    </small>
                  </div>

                  <div className="topic-progress-bar">
                    <span
                      style={{ width: `${topicProgress}%` }}
                    />
                  </div>

                  <span className="topic-progress-percentage">
                    {topicProgress}%
                  </span>
                </Link>
              )
            })}
          </div>
        )}
      </section>

      <footer className="dashboard-footer">
        Made for little steps and a lighter footprint <span>♥</span>
      </footer>
    </main>
  )
}