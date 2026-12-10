
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import {
  getMyQuizzes,
  duplicateStudentQuiz,
} from '../services/studentQuizAuthoringService'

import type {
  MyQuiz,
} from '../services/studentQuizAuthoringService'

import '../styles/QuizManagement.css'
import '../styles/MyQuizzes.css'

// ========================================
// HELPERS
// ========================================

function formatDate(date: string | null): string {
  if (!date) return '—'

  return new Date(date).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function getStatus(quiz: MyQuiz): string {
  if (quiz.archived_at) return 'Archived'
  if (quiz.moderation_status === 'suspended') return 'Suspended'

  if (quiz.review_status === 'pending') return 'Pending Review'
  if (quiz.review_status === 'rejected') return 'Rejected'
  if (quiz.is_current_published) return 'Published'
  if (quiz.version_status === 'draft') return 'Draft'

  return 'Unavailable'
}

function getStatusClass(quiz: MyQuiz): string {
  return getStatus(quiz).toLowerCase().replaceAll(' ', '-')
}

// ========================================
// COMPONENT
// ========================================

export default function MyQuizzes() {
  const navigate = useNavigate()

  const [quizzes, setQuizzes] = useState<MyQuiz[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [duplicatingId, setDuplicatingId] = useState<number | null>(null)

  // ========================================
  // LOAD DATA
  // ========================================

  const loadQuizzes = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const data = await getMyQuizzes()
      setQuizzes(data)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load your quizzes',
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadQuizzes()
  }, [loadQuizzes])

  // ========================================
  // ACTIONS
  // ========================================

 function handleCreateQuiz() {
  navigate('/my-quizzes/new')
}

  async function handleDuplicate(quizId: number) {
    setDuplicatingId(quizId)
    setError(null)

    try {
      const result = await duplicateStudentQuiz(quizId)
      navigate(`/my-quizzes/${result.quiz_id}/edit`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not duplicate quiz')
    } finally {
      setDuplicatingId(null)
    }
  }

  function handleOpenQuiz(quizId: number) {
    navigate(`/my-quizzes/${quizId}/edit`)
  }

  // ========================================
  // FILTER
  // ========================================

  const filteredQuizzes = quizzes.filter((quiz) => {
    const query = search.trim().toLowerCase()

    return (
      !query ||
      quiz.title?.toLowerCase().includes(query) ||
      quiz.description?.toLowerCase().includes(query)
    )
  })

  // ========================================
  // RENDER
  // ========================================

  return (
    <div className="quiz-management-page my-quizzes-page">

      <div className="quiz-management-heading">
        <div>
          <h1>My Quizzes</h1>
          <p>Create quizzes, track submissions and manage your content.</p>
        </div>

        <button
          className="quiz-create-button"
          onClick={handleCreateQuiz}
        >
          <span>+</span>
          Create Quiz
        </button>
      </div>

      <section className="quiz-directory">

        <div className="quiz-directory-header">
          <div>
            <h2>Your Quiz Collection</h2>
            <p>View your drafts, submissions and published quizzes.</p>
          </div>

          <span className="quiz-result-count">
            {quizzes.length} {quizzes.length === 1 ? 'quiz' : 'quizzes'}
          </span>
        </div>

        <div className="quiz-toolbar">
          <div className="quiz-search">
            <span>⌕</span>
            <input
              type="text"
              placeholder="Search your quizzes..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
        </div>

        {error && (
          <div className="quiz-message quiz-error">
            {error}
            <button onClick={loadQuizzes}>Try again</button>
          </div>
        )}

        <div className="quiz-table-wrapper">
          <table className="quiz-table">
            <thead>
              <tr>
                <th>QUIZ TITLE</th>
                <th>VERSION</th>
                <th>STATUS</th>
                <th>CREATED</th>
                <th>ACTION</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="quiz-message">
                    Loading your quizzes...
                  </td>
                </tr>
              ) : filteredQuizzes.length === 0 ? (
                <tr>
                  <td colSpan={5} className="quiz-message">
                    {search
                      ? 'No quizzes match your search.'
                      : 'You have not created any quizzes yet.'}
                  </td>
                </tr>
              ) : (
                filteredQuizzes.map((quiz) => {
                  const status = getStatus(quiz)
                  const canEdit =
                    !quiz.archived_at &&
                    quiz.moderation_status === 'active' &&
                    quiz.version_status === 'draft' &&
                    quiz.review_status === 'not_submitted'

                  const canDuplicate =
                    !quiz.archived_at &&
                    quiz.moderation_status === 'active' &&
                    (
                      quiz.is_current_published ||
                      quiz.review_status === 'rejected'
                    )

                  return (
                    <tr key={quiz.quiz_id}>
                      <td>
                        <div className="quiz-title-cell">
                          <strong>{quiz.title || 'Untitled Quiz'}</strong>
                          <span>
                            {quiz.description || 'No description'}
                          </span>

                          {quiz.review_feedback && (
                            <span className="quiz-review-feedback">
                              Review feedback: {quiz.review_feedback}
                            </span>
                          )}

                          {quiz.suspension_reason && (
                            <span className="quiz-review-feedback">
                              Suspension reason: {quiz.suspension_reason}
                            </span>
                          )}
                        </div>
                      </td>

                      <td>
                        {quiz.version_number
                          ? `v${quiz.version_number}`
                          : '—'}
                      </td>

                      <td>
                        <span
                          className={`quiz-status status-${getStatusClass(quiz)}`}
                        >
                          <span />
                          {status}
                        </span>
                      </td>

                      <td>{formatDate(quiz.quiz_created_at)}</td>

                      <td>
                        <div className="quiz-row-actions">
                          <button
                            className="quiz-action-button"
                            onClick={() => handleOpenQuiz(quiz.quiz_id)}
                          >
                            {canEdit ? 'Edit' : 'View'}
                          </button>

                          {canDuplicate && (
                            <button
                              className="quiz-action-button"
                              onClick={() => handleDuplicate(quiz.quiz_id)}
                              disabled={duplicatingId === quiz.quiz_id}
                            >
                              {duplicatingId === quiz.quiz_id
                                ? 'Duplicating...'
                                : 'Duplicate'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

      </section>
    </div>
  )
}
