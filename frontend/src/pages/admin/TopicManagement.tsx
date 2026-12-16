
import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'

import {
  getAdminTopics,
  saveTopic,
  setTopicArchived,
} from '../../services/learningMapService'

import type { LearningTopic } from '../../services/learningMapService'

import '../../styles/TopicManagement.css'

export default function TopicManagement() {
  const navigate = useNavigate()

  const [topics, setTopics] = useState<LearningTopic[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const [showForm, setShowForm] = useState(false)
  const [editingTopic, setEditingTopic] = useState<LearningTopic | null>(null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')

  async function loadTopics() {
    try {
      setError('')
      const data = await getAdminTopics()
      setTopics(data)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load topics.',
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadTopics()
  }, [])

  function openCreateForm() {
    setEditingTopic(null)
    setTitle('')
    setDescription('')
    setError('')
    setShowForm(true)
  }

  function startEditing(topic: LearningTopic) {
    setEditingTopic(topic)
    setTitle(topic.title)
    setDescription(topic.description ?? '')
    setError('')
    setShowForm(true)
  }

  function closeForm() {
    setShowForm(false)
    setEditingTopic(null)
    setTitle('')
    setDescription('')
    setError('')
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!title.trim()) {
      setError('Please enter a topic title.')
      return
    }

    try {
      setSaving(true)
      setError('')

      await saveTopic({
        ...(editingTopic ? { id: editingTopic.id } : {}),
        title: title.trim(),
        description: description.trim(),
      })

      closeForm()
      await loadTopics()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to save topic.',
      )
    } finally {
      setSaving(false)
    }
  }

  async function handleArchive(topic: LearningTopic) {
    const isArchived = Boolean(topic.archivedAt)

    const confirmed = window.confirm(
      isArchived
        ? `Restore "${topic.title}"?`
        : `Archive "${topic.title}"? Students will no longer see this topic.`,
    )

    if (!confirmed) return

    try {
      setError('')
      await setTopicArchived(topic.id, !isArchived)
      await loadTopics()
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to update topic.',
      )
    }
  }

  if (loading) {
    return (
      <div className="topic-management-page">
        <p>Loading topics...</p>
      </div>
    )
  }

  return (
    <div className="topic-management-page">
      <header className="topic-management-header">
        <div>
          <h1>Topic Management</h1>
          <p>Organize learning topics and manage their learning maps.</p>
        </div>

        <button
          type="button"
          className="topic-primary-button"
          onClick={showForm ? closeForm : openCreateForm}
        >
          {showForm ? 'Close Form' : '+ New Topic'}
        </button>
      </header>

      {error && (
        <div className="topic-error" role="alert">
          {error}
        </div>
      )}

      <div
        className={`topic-management-layout ${
          showForm ? 'with-form' : ''
        }`}
      >
        <section className="topic-list-panel">
          <div className="topic-section-heading">
            <h2>All Topics</h2>
            <span>{topics.length} topics</span>
          </div>

          {topics.length === 0 ? (
            <div className="topic-empty-state">
              <h3>No topics yet</h3>
              <p>Create your first topic to start organizing lessons.</p>
              <button
                type="button"
                className="topic-primary-button"
                onClick={openCreateForm}
              >
                + Create First Topic
              </button>
            </div>
          ) : (
            <div className="topic-list">
              {topics.map((topic) => {
                const isArchived = Boolean(topic.archivedAt)

                return (
                  <article className="topic-card" key={topic.id}>
                    <div className="topic-card-main">
                      <div className="topic-card-title-row">
                        <h3>{topic.title}</h3>

                        <span
                          className={`topic-status ${
                            isArchived ? 'archived' : 'active'
                          }`}
                        >
                          {isArchived ? 'Archived' : 'Active'}
                        </span>
                      </div>

                      <p>
                        {topic.description || 'No description provided.'}
                      </p>

                      <span className="topic-card-id">
                        Topic ID: {topic.id}
                      </span>
                    </div>

                    <div className="topic-card-actions">
                      <button
                        type="button"
                        className="topic-secondary-button"
                        onClick={() => startEditing(topic)}
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        className="topic-secondary-button"
                        disabled={isArchived}
                        onClick={() =>
                          navigate(
                            `/admin/learning/topics/${topic.id}/tree`,
                          )
                        }
                      >
                        Learning Tree
                      </button>

                      <button
                        type="button"
                        className={`topic-text-button ${
                          isArchived ? 'restore' : 'archive'
                        }`}
                        onClick={() => void handleArchive(topic)}
                      >
                        {isArchived ? 'Restore' : 'Archive'}
                      </button>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </section>

        {showForm && (
          <section className="topic-form-panel">
            <div className="topic-section-heading">
              <h2>{editingTopic ? 'Edit Topic' : 'Create Topic'}</h2>
            </div>

            <form onSubmit={handleSubmit} className="topic-form">
              <div className="topic-form-field">
                <label htmlFor="topic-title">Topic Title</label>
                <input
                  id="topic-title"
                  type="text"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="e.g. Waste Sorting"
                  maxLength={150}
                  required
                />
              </div>

              <div className="topic-form-field">
                <label htmlFor="topic-description">Description</label>
                <textarea
                  id="topic-description"
                  value={description}
                  onChange={(event) =>
                    setDescription(event.target.value)
                  }
                  placeholder="What will students learn in this topic?"
                  rows={5}
                />
              </div>

              <div className="topic-form-actions">
                <button
                  type="button"
                  className="topic-secondary-button"
                  onClick={closeForm}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="topic-primary-button"
                  disabled={saving || !title.trim()}
                >
                  {saving
                    ? 'Saving...'
                    : editingTopic
                      ? 'Save Changes'
                      : 'Create Topic'}
                </button>
              </div>
            </form>
          </section>
        )}
      </div>
    </div>
  )
}
