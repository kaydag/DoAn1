
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import './Learn.css'

import {
  getLearnPageData,
  type LearnPageData,
} from '../services/learnService'

export default function Learn() {
  const [pageData, setPageData] = useState<LearnPageData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  async function loadLearnPage() {
    try {
      setLoading(true)
      setError(null)

      const data = await getLearnPageData()
      setPageData(data)
    } catch (err) {
      console.error('Failed to load learning page:', err)
      setError('Unable to load learning content. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadLearnPage()
  }, [])

  if (loading) {
    return (
      <main className="learn-content">
        <p className="learn-state-message">
          Loading your learning journey...
        </p>
      </main>
    )
  }

  if (error || !pageData) {
    return (
      <main className="learn-content">
        <div className="learn-state-card">
          <p role="alert">
            {error ?? 'Learning content is unavailable.'}
          </p>

          <button type="button" onClick={() => void loadLearnPage()}>
            Try again
          </button>
        </div>
      </main>
    )
  }

  const { user, topics } = pageData

  const overallProgress = user.totalLessons > 0
    ? Math.round(
        (user.completedLessons / user.totalLessons) * 100
      )
    : 0

  return (
    <main className="learn-content">
      <section className="learn-heading">
        <span className="learn-eyebrow">YOUR LEARNING JOURNEY</span>

        <h1>Grow your knowledge.</h1>

        <p>
          Explore the topics, follow your learning paths, and build
          greener everyday habits one lesson at a time.
        </p>
      </section>

      <section className="learn-overview">
        <div className="learn-overview-top">
          <div>
            <span className="learn-overview-label">
              OVERALL PROGRESS
            </span>

            <h2>
              {user.completedLessons}
              <span> / {user.totalLessons} lessons completed</span>
            </h2>
          </div>

          <strong className="learn-overview-percentage">
            {overallProgress}%
          </strong>
        </div>

        <div
          className="learn-overview-progress"
          role="progressbar"
          aria-label="Overall learning progress"
          aria-valuenow={overallProgress}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <span style={{ width: `${overallProgress}%` }} />
        </div>

        <p>
          Keep going. Every completed lesson brings you one step further.
        </p>
      </section>

      <section className="learn-topics-section">
        <div className="learn-section-heading">
          <div>
            <span className="learn-eyebrow">EXPLORE</span>
            <h2>Your learning topics</h2>
          </div>

          <span className="learn-topic-count">
            {topics.length} {topics.length === 1 ? 'topic' : 'topics'}
          </span>
        </div>

        {topics.length === 0 ? (
          <div className="learn-empty-state">
            <h3>No learning topics available yet</h3>
            <p>
              New learning content will appear here when it becomes available.
            </p>
          </div>
        ) : (
          <div className="learn-topic-grid">
            {topics.map(topic => {
              const topicProgress = topic.totalLessons > 0
                ? Math.round(
                    (topic.completedLessons / topic.totalLessons) * 100
                  )
                : 0

              const isCompleted =
                topic.totalLessons > 0 &&
                topic.completedLessons === topic.totalLessons

              return (
                <article className="learn-topic-card" key={topic.id}>
                  <div className="learn-topic-card-top">
                    <div className="learn-topic-number">
                      {String(topic.id).padStart(2, '0')}
                    </div>

                    {isCompleted && (
                      <span className="learn-topic-completed">
                        <span aria-hidden="true">✓</span>
                        Completed
                      </span>
                    )}
                  </div>

                  <h3>{topic.title}</h3>

                  <p className="learn-topic-description">
                    {topic.description || 'Explore this learning topic.'}
                  </p>

                  <div className="learn-topic-stats">
                    <span>Learning progress</span>
                    <strong>
                      {topic.completedLessons}/{topic.totalLessons}
                    </strong>
                  </div>

                  <div
                    className="learn-topic-progress"
                    role="progressbar"
                    aria-label={`${topic.title} progress`}
                    aria-valuenow={topicProgress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <span style={{ width: `${topicProgress}%` }} />
                  </div>

                  <Link
                    className="learn-topic-button"
                    to={`/learn/${topic.id}`}
                  >
                    {isCompleted ? 'Review topic' : 'Explore topic'}
                    <span aria-hidden="true">→</span>
                  </Link>
                </article>
              )
            })}
          </div>
        )}
      </section>
    </main>
  )
}
