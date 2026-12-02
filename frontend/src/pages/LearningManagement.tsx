
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Lesson } from '../services/mockLessonService'
import { createLessonInSupabase, getLessonsFromSupabase } from '../services/lessonService'
import '../styles/LearningManagement.css'



type FilterType =
  | 'all'
  | 'draft'
  | 'published'
  | 'on-map'
  | 'not-placed'

export default function LearningManagement() {
  const navigate = useNavigate()

  const [lessons, setLessons] = useState<Lesson[]>([])
  const [activeFilter, setActiveFilter] = useState<FilterType>('all')
  const [search, setSearch] = useState('')
  const [topicFilter, setTopicFilter] = useState('all')
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)

  async function loadLessons() {
    setLoading(true)

    try {
      const data = await getLessonsFromSupabase()
      setLessons(data)
    } catch {
      console.error('Could not load lessons.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadLessons()
  }, [])

  const topics = useMemo(
    () => [...new Set(lessons.map((lesson) => lesson.topic))],
    [lessons]
  )

  const counts = {
    all: lessons.length,
    draft: lessons.filter((lesson) => !lesson.published).length,
    published: lessons.filter((lesson) => lesson.published).length,
    onMap: lessons.filter((lesson) => lesson.onMap).length,
    notPlaced: lessons.filter((lesson) => !lesson.onMap).length,
  }

  const filteredLessons = lessons.filter((lesson) => {
    const matchesSearch = lesson.title
      .toLowerCase()
      .includes(search.toLowerCase())

    const matchesTopic =
      topicFilter === 'all' || lesson.topic === topicFilter

    let matchesStatus = true

    switch (activeFilter) {
      case 'draft':
        matchesStatus = !lesson.published
        break
      case 'published':
        matchesStatus = lesson.published
        break
      case 'on-map':
        matchesStatus = lesson.onMap
        break
      case 'not-placed':
        matchesStatus = !lesson.onMap
        break
    }

    return matchesSearch && matchesTopic && matchesStatus
  })

  async function handleCreateLesson() {
    setCreating(true)

    try {
      const newLesson = await createLessonInSupabase()
      navigate(`/admin/learning/lessons/${newLesson.id}/edit`)
    } catch {
      console.error('Could not create lesson.')
      setCreating(false)
    }
  }

  function getLessonStatus(lesson: Lesson) {
    if (!lesson.published) {
      return {
        label: 'Draft',
        className: 'lm-status-draft',
      }
    }

    if (lesson.onMap) {
      return {
        label: 'On learning map',
        className: 'lm-status-map',
      }
    }

    return {
      label: 'Published · Not placed',
      className: 'lm-status-published',
    }
  }

  return (
    <div className="learning-management">
      <div className="lm-heading">
        <div>
          <h1>Lesson Management</h1>
          <p>
            Create, organize and manage your learning materials.
          </p>
        </div>

        <button
          className="lm-create-button"
          onClick={handleCreateLesson}
          disabled={creating}
        >
          {creating ? 'Creating...' : '+ Create Lesson'}
        </button>
      </div>

      {/* Summary */}
      <div className="lm-summary-grid">
        <div className="lm-summary-card">
          <span>Total lessons</span>
          <strong>{counts.all}</strong>
          <small>All learning materials</small>
        </div>

        <div className="lm-summary-card">
          <span>Drafts</span>
          <strong>{counts.draft}</strong>
          <small>Unpublished lessons</small>
        </div>

        <div className="lm-summary-card">
          <span>Published</span>
          <strong>{counts.published}</strong>
          <small>Available content</small>
        </div>

        <div className="lm-summary-card">
          <span>On learning map</span>
          <strong>{counts.onMap}</strong>
          <small>Placed in a learning path</small>
        </div>
      </div>

      {/* Library */}
      <section className="lm-library-card">
        <div className="lm-library-heading">
          <div>
            <h2>Lesson Library</h2>
            <p>
              All lessons are stored here, including drafts and lessons
              already placed on the learning map.
            </p>
          </div>
          <span className="lm-total-count">
            {filteredLessons.length} lessons
          </span>
        </div>

        {/* Filters */}
        <div className="lm-filter-tabs">
          <button
            className={activeFilter === 'all' ? 'active' : ''}
            onClick={() => setActiveFilter('all')}
          >
            All ({counts.all})
          </button>

          <button
            className={activeFilter === 'draft' ? 'active' : ''}
            onClick={() => setActiveFilter('draft')}
          >
            Drafts ({counts.draft})
          </button>

          <button
            className={activeFilter === 'published' ? 'active' : ''}
            onClick={() => setActiveFilter('published')}
          >
            Published ({counts.published})
          </button>

          <button
            className={activeFilter === 'on-map' ? 'active' : ''}
            onClick={() => setActiveFilter('on-map')}
          >
            On Map ({counts.onMap})
          </button>

          <button
            className={activeFilter === 'not-placed' ? 'active' : ''}
            onClick={() => setActiveFilter('not-placed')}
          >
            Not Placed ({counts.notPlaced})
          </button>
        </div>

        {/* Search and topic filter */}
        <div className="lm-toolbar">
          <input
            type="text"
            placeholder="Search lessons by title..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />

          <select
            value={topicFilter}
            onChange={(event) => setTopicFilter(event.target.value)}
          >
            <option value="all">All topics</option>
            {topics.map((topic) => (
              <option key={topic} value={topic}>
                {topic}
              </option>
            ))}
          </select>
        </div>

        {/* Lesson list */}
        <div className="lm-lesson-list">
          {loading ? (
            <div className="lm-empty-state">Loading lessons...</div>
          ) : filteredLessons.length === 0 ? (
            <div className="lm-empty-state">
              <strong>No lessons found</strong>
              <span>
                Try changing your filters or create a new lesson.
              </span>
            </div>
          ) : (
            filteredLessons.map((lesson) => {
              const status = getLessonStatus(lesson)

              return (
                <article className="lm-lesson-row" key={lesson.id}>
                  <div className="lm-lesson-icon">▤</div>

                  <div className="lm-lesson-info">
                    <h3>{lesson.title}</h3>
                    <div className="lm-lesson-meta">
                      <span>{lesson.topic}</span>
                      <span>·</span>
                      <span>{lesson.estimatedMinutes} min</span>
                      <span>·</span>
                      <span>{lesson.sections.length} sections</span>
                    </div>
                  </div>

                  <span className={`lm-status ${status.className}`}>
                    {status.label}
                  </span>

                  <button
                    className="lm-edit-button"
                    onClick={() =>
                      navigate(
                        `/admin/learning/lessons/${lesson.id}/edit`
                      )
                    }
                  >
                    Edit
                  </button>
                </article>
              )
            })
          )}
        </div>
      </section>
    </div>
  )
}
