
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

  useEffect(() => {
    let isMounted = true

    async function loadLearnPage() {
      try {
        setLoading(true)
        setError(null)

        const data = await getLearnPageData()

        if (isMounted) {
          setPageData(data)
        }
      } catch (err) {
        console.error('Failed to load learning page:', err)

        if (isMounted) {
          setError('Unable to load learning content. Please try again.')
        }
      } finally {
        if (isMounted) {
          setLoading(false)
        }
      }
    }

    void loadLearnPage()

    return () => {
      isMounted = false
    }
  }, [])

  if (loading) {
    return (
      <main className="learn-content">
        <p>Loading your learning journey...</p>
      </main>
    )
  }

  if (error || !pageData) {
    return (
      <main className="learn-content">
        <p role="alert">
          {error ?? 'Learning content is unavailable.'}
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

  const { user, topics } = pageData

  const progress = user.totalLessons > 0
    ? Math.round((user.completedLessons / user.totalLessons) * 100)
    : 0

  return (
    <main className="learn-content">
      <section className="learn-heading">
        <h1>Your knowledge is growing.</h1>
        <p>
          Six everyday topics. Small lessons that make a real difference.
        </p>
      </section>

      <div className="learn-progress-row">
        <span className="learn-progress-pill">
          {user.completedLessons} of {user.totalLessons} lessons completed
          {' · '}{progress}%
        </span>

        <span className="learn-progress-hint">
          Learn at your own pace. Every topic is open to you.
        </span>
      </div>

      <section className="learn-topic-grid" aria-label="Learning topics">
        {topics.map(topic => {
          const topicProgress = topic.totalLessons > 0
            ? Math.round(
                (topic.completedLessons / topic.totalLessons) * 100
              )
            : 0

          return (
            <article
              className={`learn-topic-card ${topic.featured ? 'featured' : ''}`}
              key={topic.id}
            >
              <div className={`learn-topic-art ${topic.tone}`}>
                <img
                  className="learn-topic-icon"
                  src={topic.image}
                  alt={topic.title}
                />
              </div>

              <div className="learn-topic-title-row">
                <h2>{topic.title}</h2>
                <span>
                  {topic.completedLessons} / {topic.totalLessons}
                </span>
              </div>

              <p className="learn-topic-description">
                {topic.description}
              </p>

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

              <p className="learn-topic-next">
                Up next: {topic.nextLesson}
              </p>

              <Link
                className={`learn-topic-button ${topic.featured ? 'primary' : ''}`}
                to={`/learn/${topic.id}`}
              >
                {topic.featured ? 'Continue lesson' : 'View lessons'}
                <span aria-hidden="true">→</span>
              </Link>
            </article>
          )
        })}
      </section>

      <Link className="learn-exercise-banner" to="/quiz">
        <span>
          Want to put your recycling knowledge into practice?
        </span>
        <strong>
          Try the sorting exercise <span aria-hidden="true">→</span>
        </strong>
      </Link>
    </main>
  )
}
