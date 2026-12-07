
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import {
  getMyQuizAttempts,
  getQuizById,
  type Quiz,
  type QuizAttempt,
} from '../services/quizService'

import '../styles/QuizHistory.css'

export default function QuizHistory() {
  const { quizId } = useParams()
  const navigate = useNavigate()

  const [quiz, setQuiz] = useState<Quiz | null>(null)
  const [attempts, setAttempts] = useState<QuizAttempt[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    async function loadHistory() {
      try {
        setLoading(true)
        setError('')

        const id = Number(quizId)

        if (!Number.isInteger(id) || id <= 0) {
          throw new Error('Invalid quiz ID.')
        }

        const [quizData, attemptData] = await Promise.all([
          getQuizById(id),
          getMyQuizAttempts(),
        ])

        if (!quizData) {
          throw new Error('Quiz not found.')
        }

        const quizAttempts = attemptData
          .filter(attempt => attempt.quizId === id)
          .filter(
            attempt =>
              attempt.status === 'submitted' ||
              attempt.status === 'graded'
          )
          .sort(
            (a, b) =>
              new Date(b.startedAt).getTime() -
              new Date(a.startedAt).getTime()
          )

        if (!cancelled) {
          setQuiz(quizData)
          setAttempts(quizAttempts)
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load quiz history.'
          )
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadHistory()

    return () => {
      cancelled = true
    }
  }, [quizId])

  function getStatusLabel(attempt: QuizAttempt) {
    if (attempt.status === 'submitted') return 'Awaiting review'
    return attempt.passed ? 'Passed' : 'Not passed'
  }

  function getStatusClass(attempt: QuizAttempt) {
    if (attempt.status === 'submitted') return 'pending'
    return attempt.passed ? 'passed' : 'failed'
  }

  function formatDate(date: string | null) {
    if (!date) return 'Not available'

    return new Date(date).toLocaleString(undefined, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  return (
    <main className="quiz-history">
      <div className="quiz-history-heading">
        <div>
          <span className="quiz-eyebrow">YOUR LEARNING</span>
          <h1>Quiz history</h1>
          <p>
            Review your previous attempts and revisit your results.
          </p>
        </div>

        <Link to="/quizzes" className="quiz-history-back">
          ← All quizzes
        </Link>
      </div>

      {loading && (
        <div className="quiz-history-message">
          Loading quiz history...
        </div>
      )}

      {!loading && error && (
        <div className="quiz-history-message quiz-history-error">
          {error}
        </div>
      )}

      {!loading && !error && quiz && (
        <>
          <section className="quiz-history-summary">
            <div>
              <span className="quiz-history-label">QUIZ</span>
              <h2>
                {quiz.currentVersion?.title ??
                  attempts[0]?.quizTitleSnapshot ??
                  'Quiz'}
              </h2>
            </div>

            <div className="quiz-history-total">
              <strong>{attempts.length}</strong>
              <span>
                {attempts.length === 1 ? 'Attempt' : 'Attempts'}
              </span>
            </div>
          </section>

          <section className="quiz-history-list">
            <div className="quiz-history-list-heading">
              <h2>Previous attempts</h2>
              <span>Most recent first</span>
            </div>

            {attempts.length === 0 ? (
              <div className="quiz-history-empty">
                <span>📝</span>
                <h3>No completed attempts yet</h3>
                <p>
                  Your submitted quiz attempts will appear here.
                </p>
                <button
                  type="button"
                  onClick={() => navigate(`/quizzes/${quiz.id}`)}
                >
                  Start quiz
                </button>
              </div>
            ) : (
              <div className="quiz-history-items">
                {attempts.map((attempt, index) => (
                  <article
                    className="quiz-history-card"
                    key={attempt.id}
                  >
                    <div className="quiz-history-attempt-number">
                      <span>ATTEMPT</span>
                      <strong>#{attempts.length - index}</strong>
                    </div>

                    <div className="quiz-history-details">
                      <span className="quiz-history-date">
                        Submitted {formatDate(attempt.submittedAt)}
                      </span>

                      <span
                        className={`quiz-history-status ${getStatusClass(attempt)}`}
                      >
                        {getStatusLabel(attempt)}
                      </span>
                    </div>

                    <div className="quiz-history-score">
                      <span>Score</span>
                      <strong>
                        {attempt.score === null
                          ? 'Pending'
                          : `${attempt.score}%`}
                      </strong>
                    </div>

                    <button
                      type="button"
                      className="quiz-history-result-button"
                      onClick={() =>
                        navigate(
                          `/quizzes/${attempt.quizId}/result/${attempt.id}`
                        )
                      }
                    >
                      View result →
                    </button>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </main>
  )
}
