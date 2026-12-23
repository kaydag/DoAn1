
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { useLocation } from 'react-router-dom'
import {
  getMySuggestions,
  submitSuggestion,
  updateSuggestion,
  withdrawSuggestion,
  type Suggestion,
  type SuggestionCategory,
  type SuggestionInput,
} from '../services/suggestionService'
import '../styles/Suggestions.css'

const categories: { value: SuggestionCategory; label: string }[] = [
  { value: 'lesson', label: 'Lessons and learning' },
  { value: 'green_action', label: 'Green actions' },
  { value: 'points', label: 'Points and rewards' },
  { value: 'complaint', label: 'Report a problem' },
  { value: 'other', label: 'Other' },
]

const statusLabels: Record<Suggestion['status'], string> = {
  pending: 'Pending',
  under_review: 'Under review',
  responded: 'Responded',
  accepted: 'Accepted',
  rejected: 'Rejected',
  withdrawn: 'Withdrawn',
}

const PAGE_SIZE = 5

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('en', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value))
}

export default function Suggestions() {
  const location = useLocation()

  const initialCategory: SuggestionCategory =
    location.state?.category === 'green_action'
      ? 'green_action'
      : 'other'

  const [suggestions, setSuggestions] = useState<Suggestion[]>([])
  const [category, setCategory] =
    useState<SuggestionCategory>(initialCategory)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [editingId, setEditingId] = useState<number | null>(null)

  const [search, setSearch] = useState('')
  const [currentPage, setCurrentPage] = useState(1)

  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [busyId, setBusyId] = useState<number | null>(null)
  const [pageError, setPageError] = useState('')
  const [formError, setFormError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  async function loadSuggestions() {
    const data = await getMySuggestions()
    setSuggestions(data)
  }

  useEffect(() => {
    async function load() {
      try {
        await loadSuggestions()
      } catch (error) {
        setPageError(
          error instanceof Error
            ? error.message
            : 'Failed to load your suggestions.',
        )
      } finally {
        setIsLoading(false)
      }
    }

    load()
  }, [])

  useEffect(() => {
    if (!successMessage) return

    const timeout = window.setTimeout(() => {
      setSuccessMessage('')
    }, 3000)

    return () => window.clearTimeout(timeout)
  }, [successMessage])

  const filteredSuggestions = useMemo(() => {
    const query = search.trim().toLowerCase()

    if (!query) return suggestions

    return suggestions.filter((suggestion) => {
      const categoryLabel =
        categories.find((item) => item.value === suggestion.category)?.label ?? ''

      return (
        suggestion.title.toLowerCase().includes(query) ||
        suggestion.description.toLowerCase().includes(query) ||
        categoryLabel.toLowerCase().includes(query) ||
        statusLabels[suggestion.status].toLowerCase().includes(query)
      )
    })
  }, [suggestions, search])

  const totalPages = Math.max(
    1,
    Math.ceil(filteredSuggestions.length / PAGE_SIZE),
  )

  const visibleSuggestions = filteredSuggestions.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  )

  function resetForm() {
    setCategory(initialCategory)
    setTitle('')
    setDescription('')
    setEditingId(null)
    setFormError('')
  }

  function startEditing(suggestion: Suggestion) {
    setEditingId(suggestion.id)
    setCategory(suggestion.category)
    setTitle(suggestion.title)
    setDescription(suggestion.description)
    setFormError('')
    setSuccessMessage('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError('')
    setPageError('')

    const input: SuggestionInput = {
      category,
      title: title.trim(),
      description: description.trim(),
    }

    if (input.title.length < 3) {
      setFormError('Title must contain at least 3 characters.')
      return
    }

    if (input.description.length < 5) {
      setFormError('Description must contain at least 5 characters.')
      return
    }

    setIsSaving(true)

    try {
      const wasEditing = editingId !== null

      if (wasEditing) {
        await updateSuggestion(editingId, input)
      } else {
        await submitSuggestion(input)
      }

      resetForm()
      setSuccessMessage(
        wasEditing
          ? 'Changes saved successfully.'
          : 'Suggestion submitted successfully.',
      )

      try {
        await loadSuggestions()
      } catch (error) {
        setPageError(
          error instanceof Error
            ? error.message
            : 'Saved successfully, but failed to refresh your submissions.',
        )
      }
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : 'Failed to save your suggestion.',
      )
    } finally {
      setIsSaving(false)
    }
  }

  async function handleWithdraw(id: number) {
    const confirmed = window.confirm(
      'Are you sure you want to withdraw this suggestion?',
    )

    if (!confirmed) return

    setBusyId(id)
    setPageError('')

    try {
      await withdrawSuggestion(id)

      if (editingId === id) resetForm()

      setSuccessMessage('Suggestion withdrawn successfully.')

      try {
        await loadSuggestions()
      } catch (error) {
        setPageError(
          error instanceof Error
            ? error.message
            : 'Withdrawn successfully, but failed to refresh your submissions.',
        )
      }
    } catch (error) {
      setPageError(
        error instanceof Error
          ? error.message
          : 'Failed to withdraw your suggestion.',
      )
    } finally {
      setBusyId(null)
    }
  }

  function handleSearchChange(value: string) {
    setSearch(value)
    setCurrentPage(1)
  }

  return (
    <div className="suggestions-page">
      {successMessage && (
        <div className="suggestions-toast" role="status">
          <span className="suggestions-toast-icon">✓</span>
          <span>{successMessage}</span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setSuccessMessage('')}
          >
            ×
          </button>
        </div>
      )}

      <main className="suggestions-main">
        <div className="suggestions-content">
          <header className="suggestions-heading">
            <span className="suggestions-kicker">YOUR VOICE MATTERS</span>
            <h1>Suggestions</h1>
            <p>
              Share your ideas, report problems, and help us make Green Habit
              better for everyone.
            </p>
          </header>

          {pageError && (
            <p className="suggestions-message error">{pageError}</p>
          )}

          <section
            className={`suggestions-form-card ${
              editingId !== null ? 'is-editing' : 'is-creating'
            }`}
          >
            <div className="suggestions-section-heading">
              <div>
                <span className="suggestions-section-icon">
                  {editingId !== null ? '✎' : '✳'}
                </span>
                <h2>
                  {editingId !== null
                    ? 'Editing suggestion'
                    : 'Create a suggestion'}
                </h2>
              </div>
              <p>
                {editingId !== null
                  ? 'You are updating an existing submission. Your changes will be saved to that suggestion.'
                  : 'Have an idea or something to report? Start a new submission below.'}
              </p>
            </div>

            {editingId !== null && (
              <div className="suggestions-editing-notice">
                <span>✎</span>
                <div>
                  <strong>You are editing an existing suggestion</strong>
                  <p>
                    Make your changes below, or cancel to leave it unchanged.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={resetForm}
                  disabled={isSaving}
                >
                  Cancel editing
                </button>
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <label htmlFor="suggestion-category">Category</label>
              <select
                id="suggestion-category"
                value={category}
                onChange={(event) =>
                  setCategory(event.target.value as SuggestionCategory)
                }
                disabled={isSaving}
              >
                {categories.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>

              <label htmlFor="suggestion-title">Title</label>
              <input
                id="suggestion-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Give your suggestion a clear title"
                minLength={3}
                maxLength={150}
                required
                disabled={isSaving}
              />

              <label htmlFor="suggestion-description">Description</label>
              <textarea
                id="suggestion-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Explain your idea, the problem you noticed, or how we could improve..."
                minLength={5}
                maxLength={5000}
                rows={5}
                required
                disabled={isSaving}
              />

              {formError && (
                <p className="suggestions-form-error">{formError}</p>
              )}

              <div className="suggestions-form-footer">
                <span>{description.length}/5000 characters</span>

                <div className="suggestions-form-actions">
                  {editingId !== null && (
                    <button
                      type="button"
                      className="suggestions-button secondary"
                      onClick={resetForm}
                      disabled={isSaving}
                    >
                      Cancel
                    </button>
                  )}

                  <button
                    type="submit"
                    className="suggestions-button primary"
                    disabled={isSaving}
                  >
                    {isSaving
                      ? 'Saving...'
                      : editingId !== null
                        ? 'Save changes'
                        : 'Submit suggestion'}
                  </button>
                </div>
              </div>
            </form>
          </section>

          <section className="suggestions-history">
            <div className="suggestions-history-heading">
              <div>
                <span className="suggestions-kicker">YOUR ACTIVITY</span>
                <h2>My submissions</h2>
              </div>
              <span className="suggestions-count">
                {suggestions.length} total
              </span>
            </div>

            <div className="suggestions-search">
              <span aria-hidden="true">⌕</span>
              <input
                type="search"
                value={search}
                onChange={(event) => handleSearchChange(event.target.value)}
                placeholder="Search your suggestions..."
                aria-label="Search your suggestions"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => handleSearchChange('')}
                  aria-label="Clear search"
                >
                  ×
                </button>
              )}
            </div>

            {isLoading ? (
              <p className="suggestions-empty">Loading your submissions...</p>
            ) : filteredSuggestions.length === 0 ? (
              <div className="suggestions-empty-card">
                <span>{search ? '⌕' : '🌱'}</span>
                <h3>
                  {search ? 'No matching suggestions' : 'No submissions yet'}
                </h3>
                <p>
                  {search
                    ? 'Try another search term.'
                    : 'Your suggestions will appear here after you submit your first idea.'}
                </p>
              </div>
            ) : (
              <>
                <div className="suggestions-list">
                  {visibleSuggestions.map((suggestion) => (
                    <article className="suggestion-card" key={suggestion.id}>
                      <div className="suggestion-card-header">
                        <div className="suggestion-card-title">
                          <span className="suggestion-category">
                            {categories.find(
                              (item) => item.value === suggestion.category,
                            )?.label ?? 'Other'}
                          </span>
                          <h3>{suggestion.title}</h3>
                        </div>

                        <span
                          className={`suggestion-status ${suggestion.status}`}
                        >
                          {statusLabels[suggestion.status]}
                        </span>
                      </div>

                      <p className="suggestion-description">
                        {suggestion.description}
                      </p>

                      <div className="suggestion-card-footer">
                        <span>
                          Submitted {formatDate(suggestion.created_at)}
                        </span>

                        {suggestion.status === 'pending' && (
                          <div className="suggestion-actions">
                            <button
                              type="button"
                              onClick={() => startEditing(suggestion)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="withdraw"
                              disabled={busyId === suggestion.id}
                              onClick={() => handleWithdraw(suggestion.id)}
                            >
                              {busyId === suggestion.id
                                ? 'Withdrawing...'
                                : 'Withdraw'}
                            </button>
                          </div>
                        )}
                      </div>

                      {suggestion.admin_response && (
                        <div className="suggestion-response">
                          <strong>Response from Green Habit</strong>
                          <p>{suggestion.admin_response}</p>
                          {suggestion.reviewed_at && (
                            <span>
                              Responded {formatDate(suggestion.reviewed_at)}
                            </span>
                          )}
                        </div>
                      )}
                    </article>
                  ))}
                </div>

                {filteredSuggestions.length > PAGE_SIZE && (
                  <div className="suggestions-pagination">
                    <span>
                      Showing {(currentPage - 1) * PAGE_SIZE + 1}–
                      {Math.min(
                        currentPage * PAGE_SIZE,
                        filteredSuggestions.length,
                      )}{' '}
                      of {filteredSuggestions.length}
                    </span>

                    <div>
                      <button
                        type="button"
                        disabled={currentPage === 1}
                        onClick={() =>
                          setCurrentPage((page) => Math.max(1, page - 1))
                        }
                      >
                        Previous
                      </button>
                      <span>
                        Page {currentPage} of {totalPages}
                      </span>
                      <button
                        type="button"
                        disabled={currentPage === totalPages}
                        onClick={() =>
                          setCurrentPage((page) =>
                            Math.min(totalPages, page + 1),
                          )
                        }
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      </main>
    </div>
  )
}
