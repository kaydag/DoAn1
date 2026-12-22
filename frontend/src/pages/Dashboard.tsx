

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

  async function loadDashboard() {
    try {
      setLoading(true)
      setError(null)

      const data = await getDashboardPageData()
      setDashboard(data)
    } catch (err) {
      console.error('Failed to load dashboard:', err)
      setError('Unable to load your dashboard. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadDashboard()
  }, [])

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
            onClick={() => void loadDashboard()}
          >
            Try again
          </button>
        </div>
      </main>
    )
  }

  const points = profile?.total_points ?? 0


  const progress = dashboard.totalLessons > 0
    ? Math.round(
        (dashboard.completedLessons / dashboard.totalLessons) * 100
      )
    : 0

  const continueLearning = dashboard.continueLearning
  const greenActionsToday = dashboard.greenActionsToday

  return (
    <div className="dashboard">
      <div className="dashboard-main">
        <main className="dashboard-content">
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
                  Hey, {firstName}! <span>☀</span>
                </h1>

                <p className="welcome-subtitle">
                  Ready to grow a little more today?
                </p>
              </div>
            </div>

            <div className="streak-sticker">
              <span>🔥</span>
              <div>
                <strong>{dashboard.streak} days</strong>
                <small>on a little roll!</small>
              </div>
            </div>
          </section>

          <section className="stats-grid" aria-label="Your progress">
            <article className="stat-card stat-level">
              <span className="stat-doodle">✿</span>
              <p>Your level</p>
              <h2>Level {dashboard.level}</h2>

              <div className="mini-progress">
                <span />
              </div>

              <small>240 pts to Level 5</small>
            </article>

            <article className="stat-card stat-points">
              <span className="stat-doodle">✧</span>
              <p>Good things earned</p>
              <h2>{points.toLocaleString()}</h2>
              <small>
                +{dashboard.pointsThisWeek} points this week
              </small>
            </article>

            <article className="stat-card stat-lessons">
              <span className="stat-doodle">📚</span>
              <p>Knowledge growing</p>
              <h2>{Math.round(progress)}%</h2>

              <small>
                {dashboard.completedLessons} of {dashboard.totalLessons} lessons
              </small>
            </article>
          </section>

          <section className="dashboard-feature-grid">
            <article className="lesson-card">
              <div className="lesson-copy">
                <span className="section-kicker">
                  YOUR NEXT LITTLE ADVENTURE
                </span>

                <h2>{dashboard.currentLesson.title}</h2>
                <p>{dashboard.currentLesson.description}</p>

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