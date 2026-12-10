
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import {
  getAdminQuizStats,
  getAdminQuizzes,
} from '../services/adminQuizService'

import type {
  AdminQuiz,
  AdminQuizQuery,
  AdminQuizStats,
  AdminQuizStatus,
  AdminQuizReviewStatus,
} from '../services/adminQuizService'

import '../styles/QuizManagement.css'

// ========================================
// CONSTANTS
// ========================================

const PAGE_SIZE = 6

const EMPTY_STATS: AdminQuizStats = {
  totalQuizzes: 0,
  publishedQuizzes: 0,
  draftQuizzes: 0,
  totalQuestions: 0,
}

// ========================================
// HELPERS
// ========================================

function formatDate(date: string): string {
  return new Date(date).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function getStatusLabel(status: AdminQuizStatus): string {
  if (status === 'published') return 'Published'
  if (status === 'draft') return 'Draft'
  return 'Archived'
}

function getReviewStatusLabel(
  status: AdminQuizReviewStatus
): string {
  switch (status) {
    case 'pending':
      return 'Pending review'
    case 'approved':
      return 'Approved'
    case 'rejected':
      return 'Changes requested'
    case 'not_submitted':
    default:
      return 'Not submitted'
  }
}

// ========================================
// COMPONENT
// ========================================

export default function QuizManagement() {
  const navigate = useNavigate()

  const [quizzes, setQuizzes] = useState<AdminQuiz[]>([])
  const [stats, setStats] = useState<AdminQuizStats>(EMPTY_STATS)

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<AdminQuizStatus | 'all'>('all')

  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [totalPages, setTotalPages] = useState(0)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // ========================================
  // LOAD DATA
  // ========================================

  const loadData = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const query: AdminQuizQuery = {
        search,
        status,
        page,
        pageSize: PAGE_SIZE,
      }

      const [quizResponse, statsResponse] = await Promise.all([
        getAdminQuizzes(query),
        getAdminQuizStats(),
      ])
      

      setQuizzes(quizResponse.data)
      setTotal(quizResponse.total)
      setPage(quizResponse.page)
      setTotalPages(quizResponse.totalPages)
      setStats(statsResponse)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load quizzes'
      )
    } finally {
      setLoading(false)
    }
  }, [search, status, page])

  useEffect(() => {
    loadData()
  }, [loadData])

  // ========================================
  // SEARCH AND FILTERS
  // ========================================

  function handleSearch(value: string) {
    setSearch(value)
    setPage(1)
  }

  function handleStatusChange(value: AdminQuizStatus | 'all') {
    setStatus(value)
    setPage(1)
  }

  // ========================================
  // NAVIGATION
  // ========================================

  function handleCreateQuiz() {
    navigate('/admin/quizzes/new')
  }

  function handleEditQuiz(quizId: number) {
    navigate(`/admin/quizzes/${quizId}/edit`)
  }

  // ========================================
  // RENDER
  // ========================================

  return (
    <div className="quiz-management-page">

      {/* Page heading */}
      <div className="quiz-management-heading">
        <div>
          <h1>Quiz Management</h1>
          <p>
            Create, organize, review and manage educational quizzes.
          </p>
        </div>

        <button
          className="quiz-create-button"
          onClick={handleCreateQuiz}
        >
          <span>+</span>
          Create Quiz
        </button>
      </div>

      {/* Statistics */}
      <section className="quiz-management-stats">

        <div className="quiz-stat-card">
          <div className="quiz-stat-top">
            <span>Total Quizzes</span>
            <div className="quiz-stat-icon">Q</div>
          </div>
          <h2>{stats.totalQuizzes}</h2>
          <p>All non-archived quizzes</p>
        </div>

        <div className="quiz-stat-card">
          <div className="quiz-stat-top">
            <span>Published</span>
            <div className="quiz-stat-icon">✓</div>
          </div>
          <h2>{stats.publishedQuizzes}</h2>
          <p>Quizzes with a published version</p>
        </div>

        <div className="quiz-stat-card">
          <div className="quiz-stat-top">
            <span>Drafts</span>
            <div className="quiz-stat-icon">✎</div>
          </div>
          <h2>{stats.draftQuizzes}</h2>
          <p>Quizzes with draft versions</p>
        </div>

        <div className="quiz-stat-card">
          <div className="quiz-stat-top">
            <span>Total Questions</span>
            <div className="quiz-stat-icon">≡</div>
          </div>
          <h2>{stats.totalQuestions}</h2>
          <p>Across all quiz versions</p>
        </div>

      </section>

      {/* Quiz directory */}
      <section className="quiz-directory">

        <div className="quiz-directory-header">
          <div>
            <h2>All Quizzes</h2>
            <p>
              Manage quiz content, review submissions and publication status.
            </p>
          </div>

          <span className="quiz-result-count">
            {total} {total === 1 ? 'quiz' : 'quizzes'}
          </span>
        </div>

        {/* Search and filters */}
        <div className="quiz-toolbar">

          <div className="quiz-search">
            <span>⌕</span>
            <input
              type="text"
              placeholder="Search quizzes..."
              value={search}
              onChange={(event) => handleSearch(event.target.value)}
            />
          </div>

          <select
            value={status}
            onChange={(event) =>
              handleStatusChange(
                event.target.value as AdminQuizStatus | 'all'
              )
            }
          >
            <option value="all">All publication statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="archived">Archived</option>
          </select>

        </div>

        {/* Quiz table */}
        <div className="quiz-table-wrapper">
          <table className="quiz-table">
            <thead>
              <tr>
                <th>QUIZ TITLE</th>
                <th>VERSION</th>
                <th>QUESTIONS</th>
                <th>PASSING SCORE</th>
                <th>PUBLICATION</th>
                <th>REVIEW</th>
                <th>CREATED</th>
                <th>ACTION</th>
              </tr>
            </thead>

            <tbody>

              {loading ? (
                <tr>
                  <td colSpan={8} className="quiz-message">
                    Loading quizzes...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td
                    colSpan={8}
                    className="quiz-message quiz-error"
                  >
                    {error}
                    <button onClick={loadData}>
                      Try again
                    </button>
                  </td>
                </tr>
              ) : quizzes.length === 0 ? (
                <tr>
                  <td colSpan={8} className="quiz-message">
                    No quizzes found.
                  </td>
                </tr>
              ) : (
                quizzes.map((quiz) => {
                  const isPending = quiz.reviewStatus === 'pending'

                  return (
                    <tr key={quiz.id}>

                      <td>
                        <div className="quiz-title-cell">
                          <strong>{quiz.title}</strong>
                          <span>
                            {quiz.description || 'No description'}
                          </span>
                        </div>
                      </td>

                      <td>
                        {quiz.versionNumber
                          ? `v${quiz.versionNumber}`
                          : '—'}
                      </td>

                      <td>{quiz.questionCount}</td>

                      <td>{quiz.passingScore}%</td>

                      {/* Publication status */}
                      <td>
                        <span
                          className={`quiz-status status-${quiz.status}`}
                        >
                          <span />
                          {getStatusLabel(quiz.status)}
                        </span>
                      </td>

                      {/* Review status */}
                      <td>
                        <span
                          className={`quiz-review-status review-${quiz.reviewStatus}`}
                        >
                          {isPending && <span className="review-indicator" />}
                          {getReviewStatusLabel(quiz.reviewStatus)}
                        </span>
                      </td>

                      <td>{formatDate(quiz.createdAt)}</td>

                      <td>
                        <button
                          className={`quiz-action-button ${
                            isPending ? 'quiz-review-button' : ''
                          }`}
                          onClick={() => handleEditQuiz(quiz.id)}
                        >
                          {isPending ? 'Review' : 'Manage'}
                        </button>
                      </td>

                    </tr>
                  )
                })
              )}

            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {!loading && !error && total > 0 && (
          <div className="quiz-pagination">

            <span>
              Showing {(page - 1) * PAGE_SIZE + 1}–
              {Math.min(page * PAGE_SIZE, total)} of {total} quizzes
            </span>

            <div>
              <button
                disabled={page <= 1}
                onClick={() => setPage((current) => current - 1)}
              >
                Previous
              </button>

              <span className="quiz-page-number">
                Page {page} of {totalPages}
              </span>

              <button
                disabled={page >= totalPages}
                onClick={() => setPage((current) => current + 1)}
              >
                Next
              </button>
            </div>

          </div>
        )}

      </section>

    </div>
  )
}
