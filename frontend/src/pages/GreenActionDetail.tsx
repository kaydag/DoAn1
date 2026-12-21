
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  getGreenActionDetail,
  type GreenActionDetail as GreenActionInfo,
} from '../services/greenActionService'
import './GreenActionDetail.css'

type Props = {
  previewAction?: GreenActionInfo
  previewMode?: boolean
  onExitPreview?: () => void
}

function getActionIcon(icon: string) {
  const icons: Record<string, string> = {
    recycle: '♻️',
    zap: '⚡',
    bike: '🚲',
    'shopping-bag': '🛍️',
    leaf: '🌱',
  }

  return icons[icon] ?? '🌱'
}

export default function GreenActionDetail({
  previewAction,
  previewMode = false,
  onExitPreview,
}: Props) {
  const { id } = useParams()
  const navigate = useNavigate()

  const [action, setAction] = useState<GreenActionInfo | null>(null)
  const [loading, setLoading] = useState(!previewMode)
  const [error, setError] = useState<string | null>(null)

  // Preview data comes directly from the editor.
  // Student mode loads the activity from Supabase.
  const currentAction = previewMode
    ? previewAction ?? null
    : action

  useEffect(() => {
    if (previewMode) return

    let cancelled = false

    async function loadAction() {
      const actionId = Number(id)

      if (!id || !Number.isSafeInteger(actionId) || actionId <= 0) {
        setAction(null)
        setLoading(false)
        return
      }

      try {
        setLoading(true)
        setError(null)

        const result = await getGreenActionDetail(actionId)

        if (!cancelled) {
          setAction(result)
        }
      } catch (err) {
        console.error('Failed to load green action:', err)

        if (!cancelled) {
          setError("We couldn't load this green action. Please try again.")
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void loadAction()

    return () => {
      cancelled = true
    }
  }, [id, previewMode])

  const goBack = () => {
    if (previewMode) {
      onExitPreview?.()
    } else {
      navigate('/green-actions')
    }
  }

  if (loading) {
    return (
      <div className="ga-detail-content">
        <main className="ga-detail-state">
          <span className="ga-detail-state-icon">🌱</span>
          <h1>Loading action...</h1>
          <p>Please wait a moment.</p>
        </main>
      </div>
    )
  }

  if (error || !currentAction) {
    return (
      <div className="ga-detail-content">
        <main className="ga-detail-state">
          <span className="ga-detail-state-icon">🌱</span>
          <h1>{error ? 'Something went wrong' : 'Action not found'}</h1>
          <p>
            {error ?? 'This green action may no longer be available.'}
          </p>

          {error && !previewMode && (
            <button onClick={() => window.location.reload()}>
              Try again
            </button>
          )}

          <button onClick={goBack}>
            {previewMode ? 'Back to editor' : 'Back to Green Actions'}
          </button>
        </main>
      </div>
    )
  }

  return (
    <div className="ga-detail-content">
      {previewMode && (
        <div className="ga-preview-notice">
          <div>
            <strong>Student preview</strong>
            <span>
              This is how the activity will appear to students.
            </span>
          </div>

          <button type="button" onClick={goBack}>
            ← Back to editor
          </button>
        </div>
      )}

      {!previewMode && (
        <button className="ga-detail-back" onClick={goBack}>
          ← Back to Green Actions
        </button>
      )}

      {/* Hero */}

      <section className="ga-detail-hero">
        <div className="ga-detail-hero-icon">
          {getActionIcon(currentAction.icon)}
        </div>

        <div className="ga-detail-hero-copy">
          <span className="ga-detail-category">
            {currentAction.category}
          </span>

          <h1>{currentAction.title || 'Untitled activity'}</h1>

          <p>
            {currentAction.description || 'No description provided yet.'}
          </p>

          <span className="ga-detail-points">
            ✧ &nbsp;+{currentAction.points} points
          </span>
        </div>

        <span className="ga-detail-decoration">✿</span>
      </section>

      {/* Main content */}

      <div className="ga-detail-layout">
        <div className="ga-detail-main-column">
          {/* Why it matters */}

          <section className="ga-detail-section">
            <span className="ga-detail-kicker">WHY IT MATTERS</span>

            <h2>A small change can make a difference.</h2>

            <p>
              {currentAction.whyItMatters ||
                'No explanation has been added yet.'}
            </p>
          </section>

          {/* Instructions */}

          <section className="ga-detail-section">
            <span className="ga-detail-kicker">HOW TO DO IT</span>

            <h2>Give it a try</h2>

            {currentAction.instructions.length > 0 ? (
              <div className="ga-detail-steps">
                {currentAction.instructions.map((instruction, index) => (
                  <div className="ga-detail-step" key={index}>
                    <span className="ga-step-number">
                      {index + 1}
                    </span>

                    <p>{instruction}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p>No instructions have been added yet.</p>
            )}
          </section>

          {/* Tips */}

          <section className="ga-detail-tips">
            <div className="ga-detail-tips-content">
              <span className="ga-detail-kicker">
                LITTLE TIPS
              </span>

              <h2>Make it easier for yourself</h2>

              {currentAction.tips.length > 0 ? (
                <ul>
                  {currentAction.tips.map((tip, index) => (
                    <li key={index}>
                      {tip}
                    </li>
                  ))}
                </ul>
              ) : (
                <p>No tips have been added yet.</p>
              )}
            </div>
          </section>
        </div>

        {/* Sidebar content */}

        <aside className="ga-detail-side-column">
          <section className="ga-detail-encouragement">
            <span>☼</span>

            <h2>Progress, not perfection.</h2>

            <p>
              You don't have to change everything at once. Every practical
              step is a good place to start.
            </p>
          </section>

          {/* Related lessons */}

          <section className="ga-detail-related">
            <span className="ga-detail-kicker">
              KEEP LEARNING
            </span>

            <h2>Related lessons</h2>

            {currentAction.relatedLessons.length > 0 ? (
              currentAction.relatedLessons.map((lesson) => (
                <Link
                  to="/learn"
                  className="ga-related-lesson"
                  key={lesson.id}
                  onClick={
                    previewMode
                      ? (event) => event.preventDefault()
                      : undefined
                  }
                >
                  <span className="ga-related-icon">📚</span>

                  <span className="ga-related-copy">
                    <strong>{lesson.title}</strong>
                    <small>{lesson.description}</small>
                    <b>Explore lesson →</b>
                  </span>
                </Link>
              ))
            ) : (
              <p>No related lessons have been added.</p>
            )}
          </section>
        </aside>
      </div>

      {/* Student action */}

      {!previewMode && (
        <div className="ga-detail-bottom">
          <div className="ga-detail-bottom-copy">
            <strong>Ready to take this little step?</strong>

            <p>
              Try it in your daily life, then mark it complete.
            </p>
          </div>

          <button
            onClick={() => navigate('/green-actions')}
            className="ga-detail-done-button"
          >
            Got it! <span>→</span>
          </button>
        </div>
      )}
    </div>
  )
}
