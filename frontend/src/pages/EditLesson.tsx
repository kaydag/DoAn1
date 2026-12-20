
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
  uploadLessonImage,
  getLessonStorageImageUrl,
} from '../services/lessonImageService'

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
  const [uploadingImageBlocks, setUploadingImageBlocks] = useState<string[]>([])
  const [imageUploadErrors, setImageUploadErrors] = useState<
    Record<string, string>
  >({})

  const isUploadingImages = uploadingImageBlocks.length > 0

  // Automatically estimate reading time from text content.
  const readingTime = useMemo(() => {
    const textContent = sections
      .flatMap((section) => section.blocks)
      .filter((block) => block.type === 'text')
      .map((block) => block.content)
      .join(' ')

    const wordCount = textContent.trim()
      ? textContent.trim().split(/\s+/).length
      : 0

    return {
      wordCount,
      minutes: wordCount > 0 ? Math.max(1, Math.ceil(wordCount / 200)) : 0,
    }
  }, [sections])

  // Load lesson and prerequisite data.
  useEffect(() => {
    async function loadData() {
      setLoading(true)
      setSavedMessage('')

      try {
        const id = Number(lessonId)

        if (!Number.isInteger(id) || id <= 0) {
          setLesson(null)
          setSavedMessage('Invalid lesson ID.')
          return
        }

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
        setSections(lessonData.sections)
        setSelectedPrerequisites(lessonData.prerequisiteIds)

        setActiveSectionId(lessonData.sections[0]?.id ?? null)
        setCollapsedSectionIds([])
      } catch (error) {
        console.error('Could not load lesson:', error)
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

  // Section navigation.

  function navigateToSection(sectionId: number) {
    setActiveSectionId(sectionId)

    setCollapsedSectionIds((current) =>
      current.filter((id) => id !== sectionId)
    )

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

  // Section actions.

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

  // Content block actions.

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

  function getImageBlockKey(sectionId: number, blockId: number) {
    return `${sectionId}:${blockId}`
  }

  async function handleImageUpload(
    sectionId: number,
    blockId: number,
    file: File
  ) {
    if (!lesson) return

    const key = getImageBlockKey(sectionId, blockId)

    setUploadingImageBlocks((current) =>
      current.includes(key) ? current : [...current, key]
    )

    setImageUploadErrors((current) => {
      const next = { ...current }
      delete next[key]
      return next
    })

    try {
      const storagePath = await uploadLessonImage(String(lesson.id), file)

      updateBlock(sectionId, blockId, 'content', storagePath)
    } catch (error) {
      console.error('Could not upload lesson image:', error)

      setImageUploadErrors((current) => ({
        ...current,
        [key]:
          error instanceof Error
            ? error.message
            : 'Image upload failed. Please try again.',
      }))
    } finally {
      setUploadingImageBlocks((current) =>
        current.filter((item) => item !== key)
      )
    }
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

  // Prerequisites.

  function togglePrerequisite(id: number) {
    setSelectedPrerequisites((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id]
    )
  }

  // Save as draft or publish.

  async function handleSave(shouldPublish: boolean) {
    if (!lesson) return

    if (!title.trim()) {
      setSavedMessage('Please enter a lesson title.')
      return
    }

    if (!topic) {
      setSavedMessage('Please select a topic.')
      return
    }

    if (shouldPublish) {
      if (sections.length === 0) {
        setSavedMessage('Add at least one lesson section before publishing.')
        return
      }

      const hasEmptyBlocks = sections.some(
        (section) =>
          !section.title.trim() ||
          section.blocks.length === 0 ||
          section.blocks.some((block) => !block.content.trim())
      )

      if (hasEmptyBlocks) {
        setSavedMessage(
          'Every section needs a title and at least one content block. Every block needs content.'
        )
        return
      }
    }

    // Warn before immediately updating published content.
    if (lesson.published && !shouldPublish) {
      const confirmed = window.confirm(
        'This lesson is currently published.\n\n' +
        'Saving these changes will immediately update the content ' +
        'students see when they access this lesson.\n\n' +
        'Existing student progress will be preserved, but students ' +
        'may encounter changed content.\n\n' +
        'Do you want to continue?'
      )

      if (!confirmed) return
    }

    setSaving(true)
    setSavedMessage('')

    try {
      const updatedLesson: Lesson = {
        id: lesson.id,
        title: title.trim(),
        topic,
        description,
        estimatedMinutes: readingTime.minutes || 1,
        published: shouldPublish,
        onMap: lesson.onMap,
        sections,
        prerequisiteIds: selectedPrerequisites,
      }

      const savedLesson = await saveLessonToSupabase(updatedLesson)

      setLesson(savedLesson)
      setTitle(savedLesson.title)
      setTopic(savedLesson.topic)
      setDescription(savedLesson.description)
      setSections(savedLesson.sections)
      setSelectedPrerequisites(savedLesson.prerequisiteIds)

      setSavedMessage(
        savedLesson.published
          ? 'Lesson changes saved successfully!'
          : shouldPublish
            ? 'Lesson published successfully!'
            : 'Draft saved successfully!'
      )
    } catch (error) {
      console.error('Could not save lesson:', error)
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
      {/* Page heading and actions */}

      <div className="edit-lesson-heading">
        <div>
          <button
            type="button"
            className="edit-lesson-back"
            onClick={() => navigate('/admin/learning')}
            disabled={saving || isUploadingImages}
          >
            ← Back to Learning Content
          </button>

          <h1>Edit Lesson</h1>
          <p>
            Create and organize lesson information and learning materials.
          </p>
        </div>

        <div className="edit-lesson-header-actions">
          <span className="edit-lesson-id">LESSON #{lesson.id}</span>

          <span
            className={`edit-lesson-status ${
              lesson.published ? 'is-published' : 'is-draft'
            }`}
          >
            {lesson.published ? 'Published' : 'Draft'}
          </span>

          <button
            type="button"
            className="edit-lesson-cancel"
            onClick={() => navigate('/admin/learning')}
            disabled={saving || isUploadingImages}
          >
            Cancel
          </button>

          {lesson.published ? (
          <button
            type="button"
            className="edit-lesson-save"
            onClick={() => handleSave(false)}
            disabled={saving || isUploadingImages}
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        ) : (
          <>
            <button
              type="button"
              className="edit-lesson-cancel"
              onClick={() => handleSave(false)}
              disabled={saving || isUploadingImages}
            >
              {saving ? 'Saving...' : 'Save Draft'}
            </button>

            <button
              type="button"
              className="edit-lesson-save"
              onClick={() => handleSave(true)}
              disabled={saving || isUploadingImages}
            >
              {saving ? 'Publishing...' : 'Publish Lesson'}
            </button>
          </>
        )}
        </div>
      </div>

      {savedMessage && (
        <div className="edit-lesson-save-message">
          {savedMessage}
        </div>
      )}

      <div className="edit-lesson-layout">
        <main className="edit-lesson-main">
          {/* Lesson details */}

          <section className="edit-lesson-card">
            <div className="edit-lesson-card-heading">
              <div>
                <h2>Lesson information</h2>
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
                Topic <span>*</span>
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
            </div>
          </section>

          {/* Lesson sections */}

          <section className="edit-lesson-card">
            <div className="edit-lesson-card-heading">
              <div>
                <h2>Lesson content</h2>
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
                                        moveBlock(section.id, blockIndex, -1)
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
                                        moveBlock(section.id, blockIndex, 1)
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
                                ) : block.type === 'image' ? (
                                  <div className="edit-lesson-image-editor">
                                    <label>
                                      Upload image
                                      <input
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp,image/gif"
                                        disabled={uploadingImageBlocks.includes(
                                          getImageBlockKey(section.id, block.id)
                                        )}
                                        onChange={(event) => {
                                          const file = event.currentTarget.files?.[0]

                                          // Reset so the same file can be selected again.
                                          event.currentTarget.value = ''

                                          if (file) {
                                            void handleImageUpload(
                                              section.id,
                                              block.id,
                                              file
                                            )
                                          }
                                        }}
                                      />
                                      <small>
                                        JPEG, PNG, WebP or GIF. Maximum file size: 5 MB.
                                      </small>
                                    </label>

                                    {uploadingImageBlocks.includes(
                                      getImageBlockKey(section.id, block.id)
                                    ) && (
                                      <p className="edit-lesson-image-uploading">
                                        Uploading image...
                                      </p>
                                    )}

                                    {imageUploadErrors[
                                      getImageBlockKey(section.id, block.id)
                                    ] && (
                                      <p className="edit-lesson-image-error">
                                        {
                                          imageUploadErrors[
                                            getImageBlockKey(section.id, block.id)
                                          ]
                                        }
                                      </p>
                                    )}

                                    {block.content && (
                                      <div className="edit-lesson-image-preview">
                                        <img
                                          src={
                                            getLessonStorageImageUrl(block.content) ?? ''
                                          }
                                          alt={block.caption || 'Lesson image preview'}
                                          style={{
                                            display: 'block',
                                            maxWidth: '100%',
                                            maxHeight: 260,
                                            objectFit: 'contain',
                                            borderRadius: 8,
                                          }}
                                        />
                                        <small>
                                          Image ready. Remember to save the lesson.
                                        </small>
                                      </div>
                                    )}
                                  </div>
                                ) : (
                                  <label>
                                    Video URL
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
                                      placeholder="https://example.com/video"
                                    />
                                    <small>Paste a video URL.</small>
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
          {/* Reading time */}

          <section className="edit-lesson-card">
            <div className="edit-lesson-card-heading">
              <div>
                <h2>Reading time</h2>
                <p>Automatically estimated from text content.</p>
              </div>
            </div>

            <div className="edit-lesson-reading-time">
              {readingTime.wordCount > 0 ? (
                <>
                  <strong>
                    ~{readingTime.minutes}{' '}
                    {readingTime.minutes === 1 ? 'minute' : 'minutes'}
                  </strong>
                  <span>
                    Based on approximately {readingTime.wordCount} words.
                  </span>
                </>
              ) : (
                <>
                  <strong>Not available yet</strong>
                  <span>
                    Add some text content to calculate the estimated reading
                    time.
                  </span>
                </>
              )}
            </div>
          </section>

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
                            onClick={() => togglePrerequisite(item.id)}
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
                        onChange={() => togglePrerequisite(item.id)}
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
        </aside>
      </div>
    </div>
  )
}
