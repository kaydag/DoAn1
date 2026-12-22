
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

  useEffect(() => {
    let isMounted = true

    async function loadDashboard() {
      try {
        setLoading(true)
        setError(null)

        const data = await getDashboardPageData()

        if (isMounted) {
          setDashboard(data)
        }
      } catch (err) {
        console.error('Failed to load dashboard:', err)

        if (isMounted) {
          setError('Unable to load your dashboard. Please try again.')
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    void loadDashboard()

    return () => {
      isMounted = false
    }
  }, [])

  if (loading) {
    return (
      <main className="dashboard-content">
        <p>Loading your dashboard...</p>
      </main>
    )
  }

  if (error || !dashboard) {
    return (
      <main className="dashboard-content">
        <p role="alert">
          {error ?? 'Dashboard data is unavailable.'}
        </p>

        <button
          type="button"
          onClick={() => window.location.reload()}
        >
          Try again
        </button>
      </main>
    )
  }

  const points = profile?.total_points ?? 0

  const progress = dashboard.totalLessons > 0
    ? (dashboard.completedLessons / dashboard.totalLessons) * 100
    : 0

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
                  <span>{dashboard.currentLesson.topic}</span>
                  <span>·</span>
                  <span>
                    Lesson {dashboard.currentLesson.lessonNumber} of{' '}
                    {dashboard.currentLesson.totalInTopic}
                  </span>
                  <span>·</span>
                  <span>{dashboard.currentLesson.duration}</span>
                </div>

                <Link className="primary-action" to="/learn">
                  Let's learn <span>→</span>
                </Link>
              </div>

              <div className="lesson-art">
                <img
                  src="/green-habit-hero.png"
                  alt="A green neighborhood and sustainable living"
                />

                <span className="art-sparkle sparkle-one">✳</span>
                <span className="art-sparkle sparkle-two">✦</span>
              </div>

              <span className="card-leaf">✿</span>
            </article>

            <article className="daily-action-card">
              <span className="action-illustration">♧</span>
              <p className="section-kicker">A TINY CHALLENGE</p>

              <h2>{dashboard.dailyChallenge.title}</h2>

              <p>{dashboard.dailyChallenge.description}</p>

              <span className="action-reward">
                ✧ +{dashboard.dailyChallenge.reward} points
              </span>

              <Link className="secondary-action" to="/green-actions">
                See today's action →
              </Link>

              <span className="action-decoration">✿</span>
            </article>
          </section>

          <section className="bottom-grid">
            <article className="rhythm-card">
              <div className="section-heading">
                <h2>Your week, so far</h2>
                <span>☀</span>
              </div>

              <p className="muted-text">
                {dashboard.learningDays} of {dashboard.totalLearningDays} learning days.
                You're doing great.
              </p>

              <div className="week-days">
                {dashboard.weekDays.map((item, index) => (
                  <div
                    className="week-day"
                    key={`${item.label}-${index}`}
                  >
                    <span
                      className={
                        item.done ? 'day-circle done' : 'day-circle'
                      }
                    >
                      {item.done ? '✓' : item.day}
                    </span>

                    <small>{item.label}</small>
                  </div>
                ))}
              </div>

              <div className="week-progress">
                <span
                  style={{
                    width: `${
                      dashboard.totalLearningDays > 0
                        ? (dashboard.learningDays /
                            dashboard.totalLearningDays) * 100
                        : 0
                    }%`,
                  }}
                />
              </div>

              <p className="encouragement">
                Three little steps already taken. Keep going! 🌿
              </p>
            </article>

            <article className="activity-card">
              <div className="section-heading">
                <h2>Little wins</h2>
                <Link to="/profile">See all →</Link>
              </div>

              <div className="activity-list">
                {dashboard.activities.map(activity => (
                  <div className="activity-item" key={activity.title}>
                    <span className="activity-icon">
                      {activity.icon}
                    </span>

                    <div className="activity-copy">
                      <strong>{activity.title}</strong>
                      <small>{activity.detail}</small>
                    </div>

                    <span className="activity-points">
                      {activity.points}
                    </span>
                  </div>
                ))}
              </div>
            </article>
          </section>

          <footer className="dashboard-footer">
            Made for little steps and a lighter footprint <span>♥</span>
          </footer>
        </main>
      </div>
    </div>
  )
}
