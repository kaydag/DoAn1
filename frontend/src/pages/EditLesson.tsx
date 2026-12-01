
import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  getLessonById,
  getPrerequisites,
  saveLesson,
  type Lesson,
  type LessonSection,
  type Prerequisite,
  type SectionType,
} from '../services/mockLessonService'
import '../styles/EditLesson.css'

export default function EditLesson() {
  const navigate = useNavigate()
  const { lessonId } = useParams()

  const [lesson, setLesson] = useState<Lesson | null>(null)
  const [availablePrerequisites, setAvailablePrerequisites] = useState<
    Prerequisite[]
  >([])

  const [title, setTitle] = useState('')
  const [topic, setTopic] = useState('Waste Sorting')
  const [description, setDescription] = useState('')
  const [estimatedMinutes, setEstimatedMinutes] = useState('5')
  const [published, setPublished] = useState(false)

  const [sections, setSections] = useState<LessonSection[]>([])
  const [selectedPrerequisites, setSelectedPrerequisites] = useState<number[]>([])
  const [prerequisiteSearch, setPrerequisiteSearch] = useState('')
  const [prerequisiteTopic, setPrerequisiteTopic] = useState('all')
  const [showPrerequisites, setShowPrerequisites] = useState(true)

  const [savedMessage, setSavedMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  // Load lesson and prerequisite data from the mock service
  useEffect(() => {
    async function loadData() {
      setLoading(true)

      try {
        const id = Number(lessonId)

        const [lessonData, prerequisiteData] = await Promise.all([
          getLessonById(id),
          getPrerequisites(),
        ])

        setAvailablePrerequisites(prerequisiteData)

        if (!lessonData) {
          setLesson(null)
          setSavedMessage('Lesson not found.')
          return
        }

        setLesson(lessonData)
        setTitle(lessonData.title)
        setTopic(lessonData.topic)
        setDescription(lessonData.description)
        setEstimatedMinutes(String(lessonData.estimatedMinutes))
        setPublished(lessonData.published)
        setSections(lessonData.sections)
        setSelectedPrerequisites(lessonData.prerequisiteIds)
      } catch {
        setLesson(null)
        setSavedMessage('Could not load lesson data.')
      } finally {
        setLoading(false)
      }
    }

    loadData()
  }, [lessonId])

  const prerequisiteTopics = useMemo(
    () => [...new Set(availablePrerequisites.map((item) => item.topic))],
    [availablePrerequisites]
  )

  const filteredPrerequisites = availablePrerequisites.filter((item) => {
    const matchesSearch = item.title
      .toLowerCase()
      .includes(prerequisiteSearch.toLowerCase())

    const matchesTopic =
      prerequisiteTopic === 'all' || item.topic === prerequisiteTopic

    return matchesSearch && matchesTopic
  })

  // Add a new content section
  function addSection(type: SectionType) {
    setSections((current) => [
      ...current,
      {
        id: Date.now(),
        title: `New ${type} section`,
        type,
        content: '',
      },
    ])
  }

  // Update a section's title or content
  function updateSection(
    id: number,
    field: 'title' | 'content',
    value: string
  ) {
    setSections((current) =>
      current.map((section) =>
        section.id === id ? { ...section, [field]: value } : section
      )
    )
  }

  // Remove a section
  function removeSection(id: number) {
    setSections((current) =>
      current.filter((section) => section.id !== id)
    )
  }

  // Reorder sections
  function moveSection(index: number, direction: -1 | 1) {
    setSections((current) => {
      const next = [...current]
      const target = index + direction

      if (target < 0 || target >= next.length) return current

      ;[next[index], next[target]] = [next[target], next[index]]

      return next
    })
  }

  // Add or remove a prerequisite
  function togglePrerequisite(id: number) {
    setSelectedPrerequisites((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    )
  }

  // Save as draft or publish
  async function handleSave(shouldPublish: boolean) {
    if (!lesson) return

    if (!title.trim()) {
      setSavedMessage('Please enter a lesson title.')
      return
    }

    if (shouldPublish && sections.length === 0) {
      setSavedMessage('Add at least one lesson section before publishing.')
      return
    }

    const minutes = Number(estimatedMinutes)

    if (!Number.isFinite(minutes) || minutes < 1) {
      setSavedMessage(
        'Estimated reading time must be at least 1 minute.'
      )
      return
    }

    setSaving(true)
    setSavedMessage('')

    try {
      const updatedLesson: Lesson = {
        id: lesson.id,
        title: title.trim(),
        topic,
        description,
        estimatedMinutes: minutes,
        published: shouldPublish,
        onMap: lesson.onMap,
        sections,
        prerequisiteIds: selectedPrerequisites,
      }

      await saveLesson(updatedLesson)

      setLesson(updatedLesson)
      setPublished(shouldPublish)

      setSavedMessage(
        shouldPublish
          ? 'Lesson published successfully!'
          : 'Draft saved successfully!'
      )
    } catch {
      setSavedMessage('Could not save lesson. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <div className="edit-lesson-page">Loading lesson...</div>
  }

  if (!lesson) {
    return (
      <div className="edit-lesson-page">
        <p>{savedMessage || 'Lesson not found.'}</p>
        <button onClick={() => navigate('/admin/learning')}>
          Back to Learning Content
        </button>
      </div>
    )
  }

  return (
    <div className="edit-lesson-page">
      <div className="edit-lesson-heading">
        <div>
          <button
            type="button"
            className="edit-lesson-back"
            onClick={() => navigate('/admin/learning')}
          >
            ← Back to Learning Content
          </button>

          <h1>Edit Lesson</h1>
          <p>
            Update lesson information, learning materials and requirements.
          </p>
        </div>

        <span className="edit-lesson-id">LESSON #{lesson.id}</span>
      </div>

      <div className="edit-lesson-layout">
        <main className="edit-lesson-main">
          {/* Lesson details */}
          <section className="edit-lesson-card">
            <div className="edit-lesson-card-heading">
              <div>
                <h2>Lesson details</h2>
                <p>Basic information about this learning material.</p>
              </div>
              <span className="edit-lesson-heading-icon">▤</span>
            </div>

            <div className="edit-lesson-form">
              <label>
                Lesson title <span>*</span>
                <input
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="Enter lesson title"
                />
              </label>

              <label>
                Topic
                <select
                  value={topic}
                  onChange={(event) => setTopic(event.target.value)}
                >
                  <option>Waste Sorting</option>
                  <option>Energy Conservation</option>
                  <option>Water Conservation</option>
                  <option>Sustainable Shopping</option>
                </select>
                <small>
                  Changing the topic may affect this lesson's existing map
                  placement.
                </small>
              </label>

              <label>
                Short description
                <textarea
                  rows={3}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Briefly describe what students will learn..."
                />
              </label>

              <label className="edit-lesson-time-field">
                Estimated reading time
                <div className="edit-lesson-input-suffix">
                  <input
                    type="number"
                    min="1"
                    value={estimatedMinutes}
                    onChange={(event) =>
                      setEstimatedMinutes(event.target.value)
                    }
                  />
                  <span>minutes</span>
                </div>
              </label>
            </div>
          </section>

          {/* Lesson sections */}
          <section className="edit-lesson-card">
            <div className="edit-lesson-card-heading">
              <div>
                <h2>Lesson sections</h2>
                <p>
                  Organize your lesson into smaller content sections.
                </p>
              </div>
              <span className="edit-lesson-heading-icon">▧</span>
            </div>

            <div className="edit-lesson-section-list">
              {sections.map((section, index) => (
                <article
                  className="edit-lesson-section"
                  key={section.id}
                >
                  <div className="edit-lesson-section-header">
                    <div className="edit-lesson-section-number">
                      {String(index + 1).padStart(2, '0')}
                    </div>

                    <div className="edit-lesson-section-heading">
                      <strong>
                        {section.title || 'Untitled section'}
                      </strong>
                      <span className={`section-type type-${section.type}`}>
                        {section.type}
                      </span>
                    </div>

                    <div className="edit-lesson-section-actions">
                      <button
                        type="button"
                        title="Move up"
                        disabled={index === 0}
                        onClick={() => moveSection(index, -1)}
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        title="Move down"
                        disabled={index === sections.length - 1}
                        onClick={() => moveSection(index, 1)}
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        title="Remove section"
                        className="section-remove"
                        onClick={() => removeSection(section.id)}
                      >
                        ×
                      </button>
                    </div>
                  </div>

                  <div className="edit-lesson-section-fields">
                    <label>
                      Section title
                      <input
                        value={section.title}
                        onChange={(event) =>
                          updateSection(
                            section.id,
                            'title',
                            event.target.value
                          )
                        }
                        placeholder="Section title"
                      />
                    </label>

                    {section.type === 'text' ? (
                      <label>
                        Text content
                        <textarea
                          rows={5}
                          value={section.content}
                          onChange={(event) =>
                            updateSection(
                              section.id,
                              'content',
                              event.target.value
                            )
                          }
                          placeholder="Write your lesson content..."
                        />
                      </label>
                    ) : (
                      <label>
                        {section.type === 'image' ? 'Image URL' : 'Video URL'}
                        <input
                          value={section.content}
                          onChange={(event) =>
                            updateSection(
                              section.id,
                              'content',
                              event.target.value
                            )
                          }
                          placeholder={
                            section.type === 'image'
                              ? 'https://example.com/image.jpg'
                              : 'https://example.com/video'
                          }
                        />
                        <small>
                          Paste a media URL. Upload integration can be added
                          later.
                        </small>
                      </label>
                    )}
                  </div>
                </article>
              ))}
            </div>

            {sections.length === 0 && (
              <div className="edit-lesson-empty">
                <strong>No sections yet</strong>
                <span>
                  Add a section to start building this lesson.
                </span>
              </div>
            )}

            <div className="edit-lesson-add-section">
              <span>Add a section</span>
              <div>
                <button
                  type="button"
                  onClick={() => addSection('text')}
                >
                  + Text
                </button>
                <button
                  type="button"
                  onClick={() => addSection('image')}
                >
                  + Image
                </button>
                <button
                  type="button"
                  onClick={() => addSection('video')}
                >
                  + Video
                </button>
              </div>
            </div>
          </section>
        </main>

        {/* Sidebar */}
        <aside className="edit-lesson-sidebar">
          {/* Prerequisites */}
          <section className="edit-lesson-card">
            <div className="edit-lesson-card-heading">
              <div>
                <h2>Prerequisites</h2>
                <p>Requirements students must complete first.</p>
              </div>
            </div>

            <div className="edit-lesson-prerequisite-note">
              Students must complete all selected prerequisites before they
              can start this lesson. These requirements are independent of
              the lesson's position in the learning map.
            </div>

            <button
              type="button"
              className="edit-lesson-collapse"
              onClick={() =>
                setShowPrerequisites((value) => !value)
              }
            >
              <strong>
                Selected prerequisites ({selectedPrerequisites.length})
              </strong>
              <span>{showPrerequisites ? '−' : '+'}</span>
            </button>

            {showPrerequisites && (
              <>
                {selectedPrerequisites.length > 0 && (
                  <div className="edit-lesson-selected">
                    {availablePrerequisites
                      .filter((item) =>
                        selectedPrerequisites.includes(item.id)
                      )
                      .map((item) => (
                        <div
                          key={item.id}
                          className="selected-prerequisite"
                        >
                          <span>{item.title}</span>
                          <button
                            type="button"
                            onClick={() =>
                              togglePrerequisite(item.id)
                            }
                            aria-label={`Remove ${item.title}`}
                          >
                            ×
                          </button>
                        </div>
                      ))}
                  </div>
                )}

                <input
                  className="edit-lesson-prerequisite-search"
                  value={prerequisiteSearch}
                  onChange={(event) =>
                    setPrerequisiteSearch(event.target.value)
                  }
                  placeholder="Search lessons..."
                />

                <select
                  className="edit-lesson-topic-filter"
                  value={prerequisiteTopic}
                  onChange={(event) =>
                    setPrerequisiteTopic(event.target.value)
                  }
                >
                  <option value="all">All topics</option>
                  {prerequisiteTopics.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>

                <div className="edit-lesson-prerequisite-list">
                  {filteredPrerequisites.map((item) => (
                    <label
                      className="edit-lesson-prerequisite-option"
                      key={item.id}
                    >
                      <input
                        type="checkbox"
                        checked={selectedPrerequisites.includes(item.id)}
                        onChange={() =>
                          togglePrerequisite(item.id)
                        }
                      />
                      <span>
                        <strong>{item.title}</strong>
                        <small>{item.topic}</small>
                      </span>
                    </label>
                  ))}

                  {filteredPrerequisites.length === 0 && (
                    <p className="edit-lesson-no-results">
                      No matching lessons found.
                    </p>
                  )}
                </div>
              </>
            )}
          </section>

          {/* Publication */}
          <section className="edit-lesson-card">
            <div className="edit-lesson-card-heading">
              <div>
                <h2>Publication</h2>
                <p>Control lesson visibility.</p>
              </div>
            </div>

            <label className="edit-lesson-publish-toggle">
              <span>
                <strong>Published</strong>
                <small>
                  {published
                    ? 'Students can access this content.'
                    : 'Only administrators can access this draft.'}
                </small>
              </span>
              <input
                type="checkbox"
                checked={published}
                onChange={(event) =>
                  setPublished(event.target.checked)
                }
              />
            </label>

            <div className="edit-lesson-progress-note">
              <strong>Progress stays safe</strong>
              <p>
                Editing lesson content does not reset students' existing
                lesson completion records.
              </p>
            </div>
          </section>
        </aside>
      </div>

      {/* Footer */}
      <footer className="edit-lesson-footer">
        <div>
          {savedMessage && (
            <span className="edit-lesson-save-message">
              {savedMessage}
            </span>
          )}
        </div>

        <div>
          <button
            type="button"
            className="edit-lesson-cancel"
            onClick={() => navigate('/admin/learning')}
            disabled={saving}
          >
            Cancel
          </button>

          <button
            type="button"
            className="edit-lesson-cancel"
            onClick={() => handleSave(false)}
            disabled={saving}
          >
            {saving ? 'Saving...' : 'Save Draft'}
          </button>

          <button
            type="button"
            className="edit-lesson-save"
            onClick={() => handleSave(true)}
            disabled={saving}
          >
            {saving ? 'Saving...' : 'Publish Lesson'}
          </button>
        </div>
      </footer>
    </div>
  )
}
