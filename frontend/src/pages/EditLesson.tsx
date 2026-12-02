import { useEffect, useMemo, useState } from 'react'
import '../styles/EditLesson.css'
import { useNavigate, useParams } from 'react-router-dom'
import {
  type ContentBlock,
  type ContentBlockType,
  type Lesson,
  type LessonSection,
  type Prerequisite,
} from '../services/mockLessonService'

import {
  getLessonById,
  saveLessonToSupabase,
  getTopics,
  getPrerequisitesFromSupabase,
  type Topic,
} from '../services/lessonService'

export default function EditLesson() {
  const navigate = useNavigate()
  const { lessonId } = useParams()

  const [lesson, setLesson] = useState<Lesson | null>(null)
  const [availablePrerequisites, setAvailablePrerequisites] = useState<
    Prerequisite[]
  >([])

  const [title, setTitle] = useState('')
  const [topic, setTopic] = useState('')
  const [availableTopics, setAvailableTopics] = useState<Topic[]>([])
  const [description, setDescription] = useState('')
  const [estimatedMinutes, setEstimatedMinutes] = useState('5')
  const [published, setPublished] = useState(false)

  const [sections, setSections] = useState<LessonSection[]>([])
  const [activeSectionId, setActiveSectionId] = useState<number | null>(null)
  const [collapsedSectionIds, setCollapsedSectionIds] = useState<number[]>([])

  const [selectedPrerequisites, setSelectedPrerequisites] = useState<number[]>([])
  const [prerequisiteSearch, setPrerequisiteSearch] = useState('')
  const [prerequisiteTopic, setPrerequisiteTopic] = useState('all')
  const [showPrerequisites, setShowPrerequisites] = useState(true)

  const [savedMessage, setSavedMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  // Load lesson and prerequisite data
  useEffect(() => {
    async function loadData() {
      setLoading(true)

      try {
        const id = Number(lessonId)

        const [lessonData, prerequisiteData, topicData] = await Promise.all([
        getLessonById(id),
        getPrerequisitesFromSupabase(id),
        getTopics(),
        ])
        setAvailableTopics(topicData)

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

        setActiveSectionId(lessonData.sections[0]?.id ?? null)
        setCollapsedSectionIds([])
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

  // Section navigation

  function navigateToSection(sectionId: number) {
    setActiveSectionId(sectionId)

    // Expand the selected section if it is collapsed.
    setCollapsedSectionIds((current) =>
      current.filter((id) => id !== sectionId)
    )

    // Scroll to the selected section.
    requestAnimationFrame(() => {
      document
        .getElementById(`lesson-section-${sectionId}`)
        ?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        })
    })
  }

  function toggleSection(sectionId: number) {
    setActiveSectionId(sectionId)

    setCollapsedSectionIds((current) =>
      current.includes(sectionId)
        ? current.filter((id) => id !== sectionId)
        : [...current, sectionId]
    )
  }

  // Section actions

  function addSection() {
    const newSection: LessonSection = {
      id: Date.now(),
      title: 'New section',
      blocks: [],
    }

    setSections((current) => [...current, newSection])
    setActiveSectionId(newSection.id)

    setCollapsedSectionIds((current) =>
      current.filter((id) => id !== newSection.id)
    )

    requestAnimationFrame(() => {
      document
        .getElementById(`lesson-section-${newSection.id}`)
        ?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        })
    })
  }

  function updateSectionTitle(id: number, value: string) {
    setSections((current) =>
      current.map((section) =>
        section.id === id ? { ...section, title: value } : section
      )
    )
  }

  function removeSection(id: number) {
    const nextSections = sections.filter((section) => section.id !== id)

    setSections(nextSections)
    setCollapsedSectionIds((current) =>
      current.filter((sectionId) => sectionId !== id)
    )

    if (activeSectionId === id) {
      setActiveSectionId(nextSections[0]?.id ?? null)
    }
  }

  function moveSection(index: number, direction: -1 | 1) {
    setSections((current) => {
      const next = [...current]
      const target = index + direction

      if (target < 0 || target >= next.length) return current

      ;[next[index], next[target]] = [next[target], next[index]]

      return next
    })
  }

  // Content block actions

  function addBlock(sectionId: number, type: ContentBlockType) {
    const newBlock: ContentBlock = {
      id: Date.now() + Math.floor(Math.random() * 1000),
      type,
      content: '',
      caption: '',
    }

    setSections((current) =>
      current.map((section) =>
        section.id === sectionId
          ? { ...section, blocks: [...section.blocks, newBlock] }
          : section
      )
    )
  }

  function updateBlock(
    sectionId: number,
    blockId: number,
    field: 'content' | 'caption',
    value: string
  ) {
    setSections((current) =>
      current.map((section) =>
        section.id === sectionId
          ? {
              ...section,
              blocks: section.blocks.map((block) =>
                block.id === blockId
                  ? { ...block, [field]: value }
                  : block
              ),
            }
          : section
      )
    )
  }

  function removeBlock(sectionId: number, blockId: number) {
    setSections((current) =>
      current.map((section) =>
        section.id === sectionId
          ? {
              ...section,
              blocks: section.blocks.filter(
                (block) => block.id !== blockId
              ),
            }
          : section
      )
    )
  }

  function moveBlock(
    sectionId: number,
    index: number,
    direction: -1 | 1
  ) {
    setSections((current) =>
      current.map((section) => {
        if (section.id !== sectionId) return section

        const blocks = [...section.blocks]
        const target = index + direction

        if (target < 0 || target >= blocks.length) return section

        ;[blocks[index], blocks[target]] = [
          blocks[target],
          blocks[index],
        ]

        return { ...section, blocks }
      })
    )
  }

  // Prerequisites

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

    if (shouldPublish) {
      if (sections.length === 0) {
        setSavedMessage('Add at least one lesson section before publishing.')
        return
      }

      const hasEmptyBlocks = sections.some(
        (section) =>
          section.blocks.length === 0 ||
          section.blocks.some((block) => !block.content.trim())
      )

      if (hasEmptyBlocks) {
        setSavedMessage(
          'Every section needs at least one content block, and every block needs content.'
        )
        return
      }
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

    const savedLesson = await saveLessonToSupabase(updatedLesson)
      setLesson(savedLesson)
      setSections(savedLesson.sections)
      setPublished(savedLesson.published)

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
      {/* Page heading */}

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
                <option value="" disabled>
                    Select a topic
                </option>

                {availableTopics.map((item) => (
                    <option key={item.id} value={item.title}>
                    {item.title}
                    </option>
                ))}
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
                  Organize your lesson into sections and add different types
                  of content to each one.
                </p>
              </div>
              <span className="edit-lesson-heading-icon">▧</span>
            </div>

            <div className="edit-lesson-builder-layout">
              {/* Section navigation sidebar */}

              <aside className="edit-lesson-section-nav">
                <div className="edit-lesson-section-nav-heading">
                  <strong>Sections</strong>
                  <span>{sections.length}</span>
                </div>

                {sections.map((section, index) => (
                  <button
                    type="button"
                    key={section.id}
                    className={`edit-lesson-section-nav-item ${
                      activeSectionId === section.id ? 'active' : ''
                    }`}
                    onClick={() => navigateToSection(section.id)}
                    title={section.title || 'Untitled section'}
                  >
                    <span className="section-nav-number">
                      {String(index + 1).padStart(2, '0')}
                    </span>

                    <span className="section-nav-title">
                      {section.title || 'Untitled section'}
                    </span>

                    <span className="section-nav-count">
                      {section.blocks.length}
                    </span>
                  </button>
                ))}

                <button
                  type="button"
                  className="edit-lesson-section-nav-add"
                  onClick={addSection}
                >
                  + Add section
                </button>
              </aside>

              {/* Section editors */}

              <div className="edit-lesson-section-list">
                {sections.map((section, index) => {
                  const isCollapsed = collapsedSectionIds.includes(section.id)

                  return (
                    <article
                      id={`lesson-section-${section.id}`}
                      className={`edit-lesson-section ${
                        activeSectionId === section.id ? 'section-active' : ''
                      }`}
                      key={section.id}
                    >
                      {/* Section heading */}

                      <div className="edit-lesson-section-header">
                        <div className="edit-lesson-section-number">
                          {String(index + 1).padStart(2, '0')}
                        </div>

                        <button
                          type="button"
                          className="edit-lesson-section-heading section-toggle"
                          onClick={() => toggleSection(section.id)}
                          aria-expanded={!isCollapsed}
                        >
                          <span className="section-toggle-icon">
                            {isCollapsed ? '▸' : '▾'}
                          </span>

                          <strong>
                            {section.title || 'Untitled section'}
                          </strong>

                          <span className="section-type">
                            {section.blocks.length}{' '}
                            {section.blocks.length === 1 ? 'block' : 'blocks'}
                          </span>
                        </button>

                        <div className="edit-lesson-section-actions">
                          <button
                            type="button"
                            title="Move section up"
                            disabled={index === 0}
                            onClick={() => moveSection(index, -1)}
                          >
                            ↑
                          </button>

                          <button
                            type="button"
                            title="Move section down"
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

                      {/* Collapsible section content */}

                      {!isCollapsed && (
                        <>
                          <div className="edit-lesson-section-fields">
                            <label>
                              Section title
                              <input
                                value={section.title}
                                onChange={(event) =>
                                  updateSectionTitle(
                                    section.id,
                                    event.target.value
                                  )
                                }
                                placeholder="Section title"
                              />
                            </label>
                          </div>

                          {/* Content blocks */}

                          <div className="edit-lesson-block-list">
                            {section.blocks.map((block, blockIndex) => (
                              <article
                                className="edit-lesson-block"
                                key={block.id}
                              >
                                <div className="edit-lesson-block-header">
                                  <strong>
                                    {block.type === 'text'
                                      ? 'Text block'
                                      : block.type === 'image'
                                        ? 'Image block'
                                        : 'Video block'}
                                  </strong>

                                  <div className="edit-lesson-section-actions">
                                    <button
                                      type="button"
                                      title="Move block up"
                                      disabled={blockIndex === 0}
                                      onClick={() =>
                                        moveBlock(
                                          section.id,
                                          blockIndex,
                                          -1
                                        )
                                      }
                                    >
                                      ↑
                                    </button>

                                    <button
                                      type="button"
                                      title="Move block down"
                                      disabled={
                                        blockIndex === section.blocks.length - 1
                                      }
                                      onClick={() =>
                                        moveBlock(
                                          section.id,
                                          blockIndex,
                                          1
                                        )
                                      }
                                    >
                                      ↓
                                    </button>

                                    <button
                                      type="button"
                                      title="Remove block"
                                      className="section-remove"
                                      onClick={() =>
                                        removeBlock(section.id, block.id)
                                      }
                                    >
                                      ×
                                    </button>
                                  </div>
                                </div>

                                {block.type === 'text' ? (
                                  <label>
                                    Text content
                                    <textarea
                                      rows={5}
                                      value={block.content}
                                      onChange={(event) =>
                                        updateBlock(
                                          section.id,
                                          block.id,
                                          'content',
                                          event.target.value
                                        )
                                      }
                                      placeholder="Write your lesson content..."
                                    />
                                  </label>
                                ) : (
                                  <label>
                                    {block.type === 'image'
                                      ? 'Image URL'
                                      : 'Video URL'}
                                    <input
                                      value={block.content}
                                      onChange={(event) =>
                                        updateBlock(
                                          section.id,
                                          block.id,
                                          'content',
                                          event.target.value
                                        )
                                      }
                                      placeholder={
                                        block.type === 'image'
                                          ? 'https://example.com/image.jpg'
                                          : 'https://example.com/video'
                                      }
                                    />
                                    <small>
                                      Paste a media URL. Upload integration can
                                      be added later.
                                    </small>
                                  </label>
                                )}

                                <label>
                                  Caption (optional)
                                  <input
                                    value={block.caption}
                                    onChange={(event) =>
                                      updateBlock(
                                        section.id,
                                        block.id,
                                        'caption',
                                        event.target.value
                                      )
                                    }
                                    placeholder="Add a caption or description..."
                                  />
                                </label>
                              </article>
                            ))}

                            {section.blocks.length === 0 && (
                              <div className="edit-lesson-empty">
                                <strong>No content blocks yet</strong>
                                <span>
                                  Add text, images or videos to this section.
                                </span>
                              </div>
                            )}
                          </div>

                          {/* Add content block */}

                          <div className="edit-lesson-add-block">
                            <span>Add content block</span>

                            <div>
                              <button
                                type="button"
                                onClick={() => addBlock(section.id, 'text')}
                              >
                                + Text
                              </button>

                              <button
                                type="button"
                                onClick={() => addBlock(section.id, 'image')}
                              >
                                + Image
                              </button>

                              <button
                                type="button"
                                onClick={() => addBlock(section.id, 'video')}
                              >
                                + Video
                              </button>
                            </div>
                          </div>
                        </>
                      )}
                    </article>
                  )
                })}

                {sections.length === 0 && (
                  <div className="edit-lesson-empty">
                    <strong>No sections yet</strong>
                    <span>
                      Add a section to start building this lesson.
                    </span>
                  </div>
                )}

                <button
                  type="button"
                  className="edit-lesson-add-section-main"
                  onClick={addSection}
                >
                  + Add section
                </button>
              </div>
            </div>
          </section>
        </main>

        {/* Right sidebar */}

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
