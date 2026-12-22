
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import {
  getAdminGreenActionCategories,
  getAdminGreenActionForEditor,
  getAdminGreenActionLessons,
  saveAdminGreenAction,
} from '../../services/adminGreenActionService'

import type {
  AdminGreenActionCategory,
  AdminGreenActionEditorData,
  AdminGreenActionLesson,
  SaveAdminGreenActionInput,
} from '../../services/adminGreenActionService'

import GreenActionDetail from '../GreenActionDetail'
import type { GreenActionDetail as GreenActionInfo } from '../../services/greenActionService'

import '../../styles/admin/GreenActionEditor.css'

type EditorForm = {
  title: string
  description: string
  points: string
  category_id: string
  is_active: boolean
  is_repeatable: boolean
  why_it_matters: string
  instructions: string
  tips: string
  lesson_ids: number[]
}

const initialForm: EditorForm = {
  title: '',
  description: '',
  points: '5',
  category_id: '',
  is_active: true,
  is_repeatable: false,
  why_it_matters: '',
  instructions: '',
  tips: '',
  lesson_ids: [],
}

function linesToArray(value: string): string[] {
  return value
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
}

function editorDataToForm(data: AdminGreenActionEditorData): EditorForm {
  return {
    title: data.title,
    description: data.description ?? '',
    points: String(data.points),
    category_id: data.category_id ? String(data.category_id) : '',
    is_active: data.is_active,
    is_repeatable: data.is_repeatable,
    why_it_matters: data.why_it_matters,
    instructions: data.instructions.join('\n'),
    tips: data.tips.join('\n'),
    lesson_ids: data.lesson_ids,
  }
}

export default function GreenActionEditor() {
  const navigate = useNavigate()
  const { id } = useParams()

  const isEditing = Boolean(id)
  const actionId = id ? Number(id) : undefined

  const invalidId =
    isEditing &&
    (!actionId || !Number.isSafeInteger(actionId) || actionId <= 0)

  const [form, setForm] = useState<EditorForm>(initialForm)
  const [categories, setCategories] = useState<AdminGreenActionCategory[]>([])
  const [lessons, setLessons] = useState<AdminGreenActionLesson[]>([])

  const [lessonSearch, setLessonSearch] = useState('')

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [isPreviewing, setIsPreviewing] = useState(false)

  const [error, setError] = useState('')
  const [notFound, setNotFound] = useState(false)

  const loadData = useCallback(async () => {
    try {
      setLoading(true)
      setError('')
      setNotFound(false)

      if (invalidId) {
        setNotFound(true)
        return
      }

      const [categoryData, lessonData, actionData] = await Promise.all([
        getAdminGreenActionCategories(),
        getAdminGreenActionLessons(),
        isEditing
          ? getAdminGreenActionForEditor(actionId!)
          : Promise.resolve(null),
      ])

      setCategories(categoryData)
      setLessons(lessonData)

      if (isEditing) {
        if (!actionData) {
          setNotFound(true)
          return
        }

        setForm(editorDataToForm(actionData))
      } else {
        setForm({
          ...initialForm,
          category_id: categoryData[0]
            ? String(categoryData[0].id)
            : '',
        })
      }
    } catch (err) {
      console.error('Failed to load green action editor:', err)
      setError('Could not load the editor. Please try again.')
    } finally {
      setLoading(false)
    }
  }, [actionId, invalidId, isEditing])

  useEffect(() => {
    void loadData()
  }, [loadData])

  function updateField<K extends keyof EditorForm>(
    field: K,
    value: EditorForm[K],
  ) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }))
  }

  function toggleLesson(lessonId: number) {
    setForm((current) => ({
      ...current,
      lesson_ids: current.lesson_ids.includes(lessonId)
        ? current.lesson_ids.filter((id) => id !== lessonId)
        : [...current.lesson_ids, lessonId],
    }))
  }

  const selectedLessons = useMemo(
    () => lessons.filter((lesson) => form.lesson_ids.includes(lesson.id)),
    [lessons, form.lesson_ids],
  )

  const filteredLessons = useMemo(() => {
    const query = lessonSearch.trim().toLowerCase()

    if (!query) return lessons

    return lessons.filter((lesson) =>
      lesson.title.toLowerCase().includes(query),
    )
  }, [lessons, lessonSearch])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    const title = form.title.trim()
    const points = Number(form.points)
    const categoryId = Number(form.category_id)

    if (!title) {
      setError('Please enter an activity title.')
      return
    }

    if (!Number.isSafeInteger(points) || points < 0) {
      setError('Points must be a whole number greater than or equal to zero.')
      return
    }

    if (!Number.isSafeInteger(categoryId) || categoryId <= 0) {
      setError('Please select a category.')
      return
    }

    const input: SaveAdminGreenActionInput = {
      title,
      description: form.description.trim() || null,
      points,
      category_id: categoryId,
      is_active: form.is_active,
      is_repeatable: form.is_repeatable,
      why_it_matters: form.why_it_matters.trim(),
      instructions: linesToArray(form.instructions),
      tips: linesToArray(form.tips),
      lesson_ids: form.lesson_ids,
    }

    try {
      setSaving(true)

      await saveAdminGreenAction(input, actionId)

      navigate('/admin/green-actions', {
        state: {
          message: isEditing
            ? 'Green action updated successfully.'
            : 'Green action created successfully.',
        },
      })
    } catch (err) {
      console.error('Failed to save green action:', err)
      setError(
        err instanceof Error
          ? err.message
          : 'Could not save the green action. Please try again.',
      )
    } finally {
      setSaving(false)
    }
  }

  const selectedCategory = categories.find(
    (category) => String(category.id) === form.category_id,
  )

  const previewAction: GreenActionInfo = {
    id: actionId ?? 0,
    title: form.title.trim() || 'Untitled activity',
    description: form.description.trim(),
    points: Math.max(0, Number(form.points) || 0),
    icon: selectedCategory?.icon ?? 'leaf',
    category: selectedCategory?.name ?? 'General',
    whyItMatters: form.why_it_matters.trim(),
    instructions: linesToArray(form.instructions),
    tips: linesToArray(form.tips),
    relatedLessons: selectedLessons.map((lesson) => ({
      id: lesson.id,
      title: lesson.title,
      description: '',
    })),
  }

  if (loading) {
    return (
      <div className="admin-green-action-editor__loading">
        <span className="admin-green-action-editor__loading-icon">🌱</span>
        Loading editor...
      </div>
    )
  }

  if (notFound) {
    return (
      <div className="admin-green-action-editor">
        <div className="admin-green-action-editor__message">
          <h2>Green action not found</h2>
          <p>The requested activity does not exist or the ID is invalid.</p>
          <button
            type="button"
            onClick={() => navigate('/admin/green-actions')}
          >
            Back to Green Actions
          </button>
        </div>
      </div>
    )
  }

  if (isPreviewing) {
    return (
      <div className="admin-green-action-editor admin-green-action-editor--preview">
        <GreenActionDetail
          previewAction={previewAction}
          previewMode
          onExitPreview={() => setIsPreviewing(false)}
        />
      </div>
    )
  }

  return (
    <div className="admin-green-action-editor">
      <div className="admin-green-action-editor__header">
        <div>
          <button
            type="button"
            className="admin-green-action-editor__back"
            onClick={() => navigate('/admin/green-actions')}
          >
            ← Back to Green Actions
          </button>

          <span className="admin-green-action-editor__eyebrow">
            CONTENT MANAGEMENT
          </span>

          <h1>{isEditing ? 'Edit Green Action' : 'Create Green Action'}</h1>

          <p>
            {isEditing
              ? 'Update the activity and its learning content.'
              : 'Create an activity for students to complete.'}
          </p>
        </div>
      </div>

      <form
        className="admin-green-action-editor__form"
        onSubmit={handleSubmit}
      >
        <section className="admin-green-action-editor__section">
          <div className="admin-green-action-editor__section-heading">
            <div>
              <h2>Basic information</h2>
              <p>The main information students see about this activity.</p>
            </div>
          </div>

          <div className="admin-green-action-editor__field">
            <label htmlFor="action-title">Activity title *</label>
            <input
              id="action-title"
              type="text"
              maxLength={150}
              required
              value={form.title}
              onChange={(event) => updateField('title', event.target.value)}
              placeholder="e.g. Bring a reusable water bottle"
            />
          </div>

          <div className="admin-green-action-editor__field">
            <label htmlFor="action-description">Description</label>
            <textarea
              id="action-description"
              rows={3}
              value={form.description}
              onChange={(event) =>
                updateField('description', event.target.value)
              }
              placeholder="Briefly describe this green action..."
            />
          </div>

          <div className="admin-green-action-editor__two-columns">
            <div className="admin-green-action-editor__field">
              <label htmlFor="action-category">Category *</label>
              <select
                id="action-category"
                required
                value={form.category_id}
                onChange={(event) =>
                  updateField('category_id', event.target.value)
                }
              >
                <option value="">Select a category</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="admin-green-action-editor__field">
              <label htmlFor="action-points">Points reward *</label>
              <input
                id="action-points"
                type="number"
                min="0"
                step="1"
                required
                value={form.points}
                onChange={(event) =>
                  updateField('points', event.target.value)
                }
              />
            </div>
          </div>
        </section>

        <section className="admin-green-action-editor__section">
          <div className="admin-green-action-editor__section-heading">
            <div>
              <h2>Activity details</h2>
              <p>Help students understand and complete the activity.</p>
            </div>
          </div>

          <div className="admin-green-action-editor__field">
            <label htmlFor="action-why">Why it matters</label>
            <textarea
              id="action-why"
              rows={3}
              value={form.why_it_matters}
              onChange={(event) =>
                updateField('why_it_matters', event.target.value)
              }
              placeholder="Explain the environmental impact..."
            />
          </div>

          <div className="admin-green-action-editor__field">
            <label htmlFor="action-instructions">Instructions</label>
            <textarea
              id="action-instructions"
              rows={5}
              value={form.instructions}
              onChange={(event) =>
                updateField('instructions', event.target.value)
              }
              placeholder={'Write one instruction per line:\nPrepare a reusable bottle.\nBring it when going out.'}
            />
            <span className="admin-green-action-editor__hint">
              Each non-empty line becomes a separate instruction.
            </span>
          </div>

          <div className="admin-green-action-editor__field">
            <label htmlFor="action-tips">Tips</label>
            <textarea
              id="action-tips"
              rows={4}
              value={form.tips}
              onChange={(event) => updateField('tips', event.target.value)}
              placeholder={'Write one tip per line:\nKeep your bottle in your bag.\nChoose a bottle that is easy to clean.'}
            />
            <span className="admin-green-action-editor__hint">
              Each non-empty line becomes a separate tip.
            </span>
          </div>
        </section>

        {/* Searchable related lesson selector */}

        <section className="admin-green-action-editor__section">
          <div className="admin-green-action-editor__section-heading">
            <div>
              <h2>Related lessons</h2>
              <p>Search and select lessons that support this activity.</p>
            </div>
          </div>

          {lessons.length === 0 ? (
            <p className="admin-green-action-editor__empty">
              No published lessons are available.
            </p>
          ) : (
            <>
              <div className="admin-green-action-editor__lesson-picker">
                <div className="admin-green-action-editor__lesson-search">
                  <span aria-hidden="true">⌕</span>
                  <input
                    type="search"
                    value={lessonSearch}
                    onChange={(event) => setLessonSearch(event.target.value)}
                    placeholder="Search lessons by title..."
                    aria-label="Search published lessons"
                  />
                  {lessonSearch && (
                    <button
                      type="button"
                      onClick={() => setLessonSearch('')}
                      aria-label="Clear lesson search"
                    >
                      ×
                    </button>
                  )}
                </div>

                {selectedLessons.length > 0 && (
                  <div className="admin-green-action-editor__selected-lessons">
                    <span className="admin-green-action-editor__selected-label">
                      SELECTED ({selectedLessons.length})
                    </span>

                    <div className="admin-green-action-editor__lesson-chips">
                      {selectedLessons.map((lesson) => (
                        <span
                          className="admin-green-action-editor__lesson-chip"
                          key={lesson.id}
                        >
                          {lesson.title}
                          <button
                            type="button"
                            onClick={() => toggleLesson(lesson.id)}
                            aria-label={`Remove ${lesson.title}`}
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                <div className="admin-green-action-editor__lesson-results">
                  <div className="admin-green-action-editor__lesson-results-heading">
                    {lessonSearch.trim()
                      ? `${filteredLessons.length} matching lesson${filteredLessons.length === 1 ? '' : 's'}`
                      : 'AVAILABLE LESSONS'}
                  </div>

                  {filteredLessons.length === 0 ? (
                    <p className="admin-green-action-editor__empty">
                      No lessons match "{lessonSearch}".
                    </p>
                  ) : (
                    filteredLessons.map((lesson) => {
                      const selected = form.lesson_ids.includes(lesson.id)

                      return (
                        <label
                          key={lesson.id}
                          className={`admin-green-action-editor__lesson ${
                            selected
                              ? 'admin-green-action-editor__lesson--selected'
                              : ''
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={selected}
                            onChange={() => toggleLesson(lesson.id)}
                          />
                          <span>{lesson.title}</span>
                          {selected && (
                            <span className="admin-green-action-editor__lesson-check">
                              ✓
                            </span>
                          )}
                        </label>
                      )
                    })
                  )}
                </div>
              </div>
            </>
          )}

          <span className="admin-green-action-editor__hint">
            {form.lesson_ids.length} lesson
            {form.lesson_ids.length === 1 ? '' : 's'} selected.
          </span>
        </section>

        <section className="admin-green-action-editor__section">
          <div className="admin-green-action-editor__section-heading">
            <div>
              <h2>Availability</h2>
              <p>Control how students can access and complete this activity.</p>
            </div>
          </div>

          <label className="admin-green-action-editor__toggle">
            <input
              type="checkbox"
              checked={form.is_repeatable}
              onChange={(event) =>
                updateField('is_repeatable', event.target.checked)
              }
            />
            <span>
              <strong>Repeatable activity</strong>
              <small>
                Students can complete this activity once per day instead of
                only once.
              </small>
            </span>
          </label>

          <label className="admin-green-action-editor__toggle">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(event) =>
                updateField('is_active', event.target.checked)
              }
            />
            <span>
              <strong>Active</strong>
              <small>
                Active activities are visible and available to students.
              </small>
            </span>
          </label>
        </section>

        {error && (
          <div className="admin-green-action-editor__error">
            {error}
          </div>
        )}

        <div className="admin-green-action-editor__footer">
          <button
            type="button"
            className="admin-green-action-editor__cancel"
            onClick={() => navigate('/admin/green-actions')}
            disabled={saving}
          >
            Cancel
          </button>

          <button
            type="button"
            className="admin-green-action-editor__preview"
            onClick={() => setIsPreviewing(true)}
            disabled={saving}
          >
            <span>◉</span>
            Preview as Student
          </button>

          <button
            type="submit"
            className="admin-green-action-editor__save"
            disabled={saving || categories.length === 0}
          >
            {saving
              ? 'Saving...'
              : isEditing
                ? 'Save Changes'
                : 'Create Green Action'}
          </button>
        </div>
      </form>
    </div>
  )
}
