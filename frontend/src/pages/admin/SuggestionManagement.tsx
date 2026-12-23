
import { useEffect, useMemo, useState } from 'react'
import {
  getAdminSuggestions,
  reviewSuggestion,
  type AdminSuggestion,
  type SuggestionCategory,
  type SuggestionStatus,
} from '../../services/suggestionService'
import '../../styles/admin/SuggestionManagement.css'

type StatusFilter =
  | 'all'
  | 'pending'
  | 'under_review'
  | 'responded'
  | 'accepted'
  | 'rejected'

type ReviewStatus = 'under_review' | 'responded' | 'accepted' | 'rejected'

const PAGE_SIZE = 8

const categories: { value: SuggestionCategory; label: string }[] = [
  { value: 'lesson', label: 'Lessons and learning' },
  { value: 'green_action', label: 'Green actions' },
  { value: 'points', label: 'Points and rewards' },
  { value: 'complaint', label: 'Report a problem' },
  { value: 'other', label: 'Other' },
]

const statusLabels: Record<SuggestionStatus, string> = {
  pending: 'Pending',
  under_review: 'Under review',
  responded: 'Responded',
  accepted: 'Accepted',
  rejected: 'Rejected',
  withdrawn: 'Withdrawn',
}

const statusTabs: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All submissions' },
  { value: 'pending', label: 'Pending' },
  { value: 'under_review', label: 'Under review' },
  { value: 'responded', label: 'Responded' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'rejected', label: 'Rejected' },
]

function formatDate(value: string | null | undefined) {
  if (!value) return '—'

  return new Date(value).toLocaleDateString('en', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function getCategoryLabel(category: SuggestionCategory) {
  return categories.find(item => item.value === category)?.label ?? 'Other'
}

export default function SuggestionManagement() {
  const [suggestions, setSuggestions] = useState<AdminSuggestion[]>([])
  const [selected, setSelected] = useState<AdminSuggestion | null>(null)

  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [currentPage, setCurrentPage] = useState(1)

  const [response, setResponse] = useState('')
  const [loading, setLoading] = useState(true)
  const [working, setWorking] = useState(false)
  const [error, setError] = useState('')
  const [actionError, setActionError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  async function loadData() {
    try {
      setLoading(true)
      setError('')

      const data = await getAdminSuggestions()
      setSuggestions(data)

      if (selected) {
        const updated = data.find(item => item.id === selected.id)
        setSelected(updated ?? null)
      }
    } catch (err) {
      console.error('Failed to load suggestions:', err)
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load suggestions.',
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [])

  const counts = useMemo(() => ({
    all: suggestions.length,
    pending: suggestions.filter(item => item.status === 'pending').length,
    under_review: suggestions.filter(item => item.status === 'under_review').length,
    responded: suggestions.filter(item => item.status === 'responded').length,
    accepted: suggestions.filter(item => item.status === 'accepted').length,
    rejected: suggestions.filter(item => item.status === 'rejected').length,
  }), [suggestions])

  const filteredSuggestions = useMemo(() => {
    const query = search.trim().toLowerCase()

    return suggestions.filter(item => {
      const matchesSearch =
        !query ||
        item.title.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query) ||
        item.student_name.toLowerCase().includes(query)

      const matchesCategory =
        categoryFilter === 'all' || item.category === categoryFilter

      const matchesStatus =
        statusFilter === 'all' || item.status === statusFilter

      return matchesSearch && matchesCategory && matchesStatus
    })
  }, [suggestions, search, categoryFilter, statusFilter])

  const totalPages = Math.max(
    1,
    Math.ceil(filteredSuggestions.length / PAGE_SIZE),
  )

  const visibleSuggestions = filteredSuggestions.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  )

  function openSuggestion(item: AdminSuggestion) {
    setSelected(item)
    setResponse(item.admin_response ?? '')
    setActionError('')
    setSuccessMessage('')
  }

  function closeSuggestion() {
    if (working) return

    setSelected(null)
    setResponse('')
    setActionError('')
  }

  function changeFilter(status: StatusFilter) {
    setStatusFilter(status)
    setCurrentPage(1)
  }

  async function handleReview(nextStatus: ReviewStatus) {
    if (!selected) return

    const requiresResponse =
      nextStatus === 'responded' ||
      nextStatus === 'accepted' ||
      nextStatus === 'rejected'

    if (requiresResponse && !response.trim()) {
      setActionError(
        'Please write a response before changing this suggestion to this status.',
      )
      return
    }

    const actionLabels: Record<ReviewStatus, string> = {
      under_review: 'move this suggestion to Under review',
      responded: 'mark this suggestion as Responded',
      accepted: 'accept this suggestion',
      rejected: 'reject this suggestion',
    }

    if (!window.confirm(`Are you sure you want to ${actionLabels[nextStatus]}?`)) {
      return
    }

    try {
      setWorking(true)
      setActionError('')
      setSuccessMessage('')

      await reviewSuggestion(selected.id, nextStatus, response)

      const updated = await getAdminSuggestions()
      setSuggestions(updated)

      const refreshed = updated.find(item => item.id === selected.id)
      setSelected(refreshed ?? null)

      setSuccessMessage(
        `Suggestion successfully marked as ${statusLabels[nextStatus]}.`,
      )
    } catch (err) {
      console.error('Failed to review suggestion:', err)
      setActionError(
        err instanceof Error
          ? err.message
          : 'Unable to update this suggestion.',
      )
    } finally {
      setWorking(false)
    }
  }

  if (loading) {
    return (
      <main className="admin-suggestions-page">
        <p className="admin-suggestions-message">Loading suggestions...</p>
      </main>
    )
  }

  if (error) {
    return (
      <main className="admin-suggestions-page">
        <h1>Suggestions</h1>
        <p className="admin-suggestions-error" role="alert">{error}</p>
        <button
          type="button"
          className="admin-suggestions-primary"
          onClick={() => void loadData()}
        >
          Try again
        </button>
      </main>
    )
  }

  return (
    <main className="admin-suggestions-page">
      <header className="admin-suggestions-header">
        <div>
          <span className="admin-suggestions-eyebrow">
            COMMUNITY MANAGEMENT
          </span>
          <h1>Suggestions</h1>
          <p>
            Review student ideas, respond to feedback, and help improve Green Habit.
          </p>
        </div>

        <button
          type="button"
          className="admin-suggestions-refresh"
          onClick={() => void loadData()}
        >
          ↻ Refresh
        </button>
      </header>

      {successMessage && (
        <div className="admin-suggestions-success" role="status">
          {successMessage}
          <button
            type="button"
            onClick={() => setSuccessMessage('')}
            aria-label="Dismiss notification"
          >
            ×
          </button>
        </div>
      )}

      <section className="admin-suggestions-stats">
        <div className="admin-suggestion-stat">
          <span>Total submissions</span>
          <strong>{counts.all}</strong>
        </div>
        <div className="admin-suggestion-stat">
          <span>Awaiting review</span>
          <strong>{counts.pending}</strong>
        </div>
        <div className="admin-suggestion-stat">
          <span>Under review</span>
          <strong>{counts.under_review}</strong>
        </div>
        <div className="admin-suggestion-stat">
          <span>Accepted</span>
          <strong>{counts.accepted}</strong>
        </div>
      </section>

      <section className="admin-suggestions-panel">
        <div className="admin-suggestions-panel-heading">
          <div>
            <h2>Submission inbox</h2>
            <span>{filteredSuggestions.length} matching submissions</span>
          </div>
        </div>

        <div className="admin-suggestion-tabs">
          {statusTabs.map(tab => (
            <button
              key={tab.value}
              type="button"
              className={statusFilter === tab.value ? 'active' : ''}
              onClick={() => changeFilter(tab.value)}
            >
              {tab.label}
              <span>{counts[tab.value]}</span>
            </button>
          ))}
        </div>

        <div className="admin-suggestions-filters">
          <input
            type="search"
            placeholder="Search title, description, or student..."
            value={search}
            onChange={event => {
              setSearch(event.target.value)
              setCurrentPage(1)
            }}
            aria-label="Search suggestions"
          />

          <select
            value={categoryFilter}
            onChange={event => {
              setCategoryFilter(event.target.value)
              setCurrentPage(1)
            }}
            aria-label="Filter by category"
          >
            <option value="all">All categories</option>
            {categories.map(item => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        {filteredSuggestions.length === 0 ? (
          <div className="admin-suggestions-empty">
            <span>✳</span>
            <h3>No suggestions found</h3>
            <p>Try changing your search or filters.</p>
          </div>
        ) : (
          <>
            <div className="admin-suggestions-table-wrapper">
              <table className="admin-suggestions-table">
                <thead>
                  <tr>
                    <th>Suggestion</th>
                    <th>Student</th>
                    <th>Category</th>
                    <th>Status</th>
                    <th>Submitted</th>
                    <th>Review</th>
                  </tr>
                </thead>

                <tbody>
                  {visibleSuggestions.map(item => (
                    <tr key={item.id}>
                      <td>
                        <div className="admin-suggestion-title-cell">
                          <strong>{item.title}</strong>
                          <span>
                            {item.description.length > 90
                              ? `${item.description.slice(0, 90)}...`
                              : item.description}
                          </span>
                        </div>
                      </td>
                      <td>{item.student_name}</td>
                      <td>{getCategoryLabel(item.category)}</td>
                      <td>
                        <span className={`admin-suggestion-status ${item.status}`}>
                          {statusLabels[item.status]}
                        </span>
                      </td>
                      <td>{formatDate(item.created_at)}</td>
                      <td>
                        <button
                          type="button"
                          className="admin-suggestion-view-button"
                          onClick={() => openSuggestion(item)}
                        >
                          View details
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {filteredSuggestions.length > PAGE_SIZE && (
              <div className="admin-suggestions-pagination">
                <span>
                  Showing {(currentPage - 1) * PAGE_SIZE + 1}–
                  {Math.min(currentPage * PAGE_SIZE, filteredSuggestions.length)} of{' '}
                  {filteredSuggestions.length}
                </span>
                <div>
                  <button
                    type="button"
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage(page => Math.max(1, page - 1))}
                  >
                    Previous
                  </button>
                  <span>Page {currentPage} of {totalPages}</span>
                  <button
                    type="button"
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage(page => Math.min(totalPages, page + 1))}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </section>

      {selected && (
        <div
          className="admin-suggestion-modal-backdrop"
          onMouseDown={event => {
            if (event.target === event.currentTarget) closeSuggestion()
          }}
        >
          <section
            className="admin-suggestion-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-suggestion-modal-title"
          >
            <header className="admin-suggestion-modal-header">
              <div>
                <span className="admin-suggestions-eyebrow">
                  SUGGESTION REVIEW
                </span>
                <h2 id="admin-suggestion-modal-title">Submission details</h2>
              </div>
              <button
                type="button"
                onClick={closeSuggestion}
                disabled={working}
                aria-label="Close details"
              >
                ×
              </button>
            </header>

            <div className="admin-suggestion-modal-body">
              <div className="admin-suggestion-meta">
                <div>
                  <span>Submitted by</span>
                  <strong>{selected.student_name}</strong>
                </div>
                <div>
                  <span>Submission date</span>
                  <strong>{formatDate(selected.created_at)}</strong>
                </div>
                <div>
                  <span>Category</span>
                  <strong>{getCategoryLabel(selected.category)}</strong>
                </div>
                <div>
                  <span>Current status</span>
                  <strong>
                    <span className={`admin-suggestion-status ${selected.status}`}>
                      {statusLabels[selected.status]}
                    </span>
                  </strong>
                </div>
              </div>

              <div className="admin-suggestion-detail">
                <span>Suggestion title</span>
                <h3>{selected.title}</h3>
              </div>

              <div className="admin-suggestion-detail">
                <span>Description</span>
                <p>{selected.description}</p>
              </div>

              {selected.admin_response && (
                <div className="admin-suggestion-existing-response">
                  <span>Previous admin response</span>
                  <p>{selected.admin_response}</p>
                  {selected.reviewed_at && (
                    <small>Last reviewed {formatDate(selected.reviewed_at)}</small>
                  )}
                </div>
              )}

              {selected.status === 'pending' ||
              selected.status === 'under_review' ||
              selected.status === 'responded' ? (
                <div className="admin-suggestion-response-editor">
                  <label htmlFor="admin-suggestion-response">
                    Admin response
                    {selected.status === 'pending' && (
                      <span> (optional until responding)</span>
                    )}
                  </label>
                  <textarea
                    id="admin-suggestion-response"
                    value={response}
                    onChange={event => setResponse(event.target.value)}
                    placeholder="Write a response to the student..."
                    rows={4}
                    maxLength={5000}
                    disabled={working}
                  />
                  <small>
                    {response.length}/5000 characters. A response is required
                    when marking as Responded, Accepted, or Rejected.
                  </small>
                </div>
              ) : null}

              {actionError && (
                <p className="admin-suggestions-error" role="alert">
                  {actionError}
                </p>
              )}

              {selected.status === 'pending' && (
                <div className="admin-suggestion-review-actions">
                  <button
                    type="button"
                    className="admin-suggestion-review-button"
                    disabled={working}
                    onClick={() => void handleReview('under_review')}
                  >
                    {working ? 'Updating...' : 'Move to under review'}
                  </button>
                </div>
              )}

              {selected.status === 'under_review' && (
                <div className="admin-suggestion-review-actions">
                  <button
                    type="button"
                    className="admin-suggestion-review-button"
                    disabled={working}
                    onClick={() => void handleReview('responded')}
                  >
                    Mark as responded
                  </button>
                  <button
                    type="button"
                    className="admin-suggestion-review-button accept"
                    disabled={working}
                    onClick={() => void handleReview('accepted')}
                  >
                    Accept suggestion
                  </button>
                  <button
                    type="button"
                    className="admin-suggestion-review-button reject"
                    disabled={working}
                    onClick={() => void handleReview('rejected')}
                  >
                    Reject suggestion
                  </button>
                </div>
              )}

              {selected.status === 'responded' && (
                <div className="admin-suggestion-review-actions">
                  <button
                    type="button"
                    className="admin-suggestion-review-button accept"
                    disabled={working}
                    onClick={() => void handleReview('accepted')}
                  >
                    Accept suggestion
                  </button>
                  <button
                    type="button"
                    className="admin-suggestion-review-button reject"
                    disabled={working}
                    onClick={() => void handleReview('rejected')}
                  >
                    Reject suggestion
                  </button>
                </div>
              )}

              {(selected.status === 'accepted' ||
                selected.status === 'rejected' ||
                selected.status === 'withdrawn') && (
                <p className="admin-suggestion-final-note">
                  This submission is closed and can no longer be reviewed.
                </p>
              )}
            </div>

            <footer className="admin-suggestion-modal-footer">
              <button
                type="button"
                className="admin-suggestion-close-button"
                onClick={closeSuggestion}
                disabled={working}
              >
                Close
              </button>
            </footer>
          </section>
        </div>
      )}
    </main>
  )
}
