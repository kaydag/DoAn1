
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import {
  createStudentQuiz,
  getMyQuizEditor,
  saveStudentQuizDraft,
  submitStudentQuizForReview,
  duplicateStudentQuiz,
} from '../services/studentQuizAuthoringService'

import type { SaveQuestionInput } from '../services/adminQuizService'
import type { AdminQuestionType } from '../services/adminQuizService'

import { getLessonsFromSupabase } from '../services/lessonService'
import '../styles/AdminQuizEditor.css'
import '../styles/StudentQuizEditor.css'

type StudentOption = {
  id?: number
  optionText: string
  displayOrder: number
  isCorrect: boolean
}

type StudentQuestion = {
  clientId: string
  id?: number
  questionText: string
  questionType: AdminQuestionType
  points: number
  isRequired: boolean
  displayOrder: number
  options: StudentOption[]
  imageCount: number
}

type StudentEditorResponse = {
  quiz: {
    id: number
    lesson_id: number | null
    archived_at: string | null
    moderation_status: 'active' | 'suspended'
    suspension_reason: string | null
  }
  version: {
    id: number
    version_number: number
    title: string
    description: string | null
    passing_score: number
    status: 'draft' | 'published' | 'superseded'
    review_status: 'not_submitted' | 'pending' | 'approved' | 'rejected'
    review_feedback: string | null
  } | null
  is_editable: boolean
  questions: {
    id: number
    question_text: string
    question_type: AdminQuestionType
    display_order: number
    points: number
    is_required: boolean
    options: {
      id: number
      option_text: string
      display_order: number
    }[]
    correct_answer_option_ids: number[]
    images: {
      id: number
      storage_path: string
      alt_text: string | null
      display_order: number
    }[]
  }[]
}

function createQuestion(displayOrder: number): StudentQuestion {
  return {
    clientId: crypto.randomUUID(),
    questionText: '',
    questionType: 'multiple_choice',
    points: 1,
    isRequired: true,
    displayOrder,
    options: [
      { optionText: '', displayOrder: 0, isCorrect: true },
      { optionText: '', displayOrder: 1, isCorrect: false },
    ],
    imageCount: 0,
  }
}

function mapQuestions(
  data: StudentEditorResponse
): StudentQuestion[] {
  return data.questions.map((question) => ({
    clientId: `question-${question.id}`,
    id: question.id,
    questionText: question.question_text,
    questionType: question.question_type,
    points: question.points,
    isRequired: question.is_required,
    displayOrder: question.display_order,
    options: question.options.map((option) => ({
      id: option.id,
      optionText: option.option_text,
      displayOrder: option.display_order,
      isCorrect: question.correct_answer_option_ids.includes(option.id),
    })),
    imageCount: question.images.length,
  }))
}

function getQuestionPreview(question: StudentQuestion, index: number) {
  return question.questionText.trim()
    ? question.questionText.trim()
    : `Question ${index + 1} (not written yet)`
}

export default function StudentQuizEditor() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isCreateMode = !id

  const [editor, setEditor] = useState<StudentEditorResponse | null>(null)
  const [questions, setQuestions] = useState<StudentQuestion[]>([])
  const [expandedQuestions, setExpandedQuestions] = useState<Set<string>>(
    new Set()
  )
  const [activeQuestionId, setActiveQuestionId] = useState('')

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [passingScore, setPassingScore] = useState(70)
  const [lessonId, setLessonId] = useState('')

  const [lessons, setLessons] = useState<
    Awaited<ReturnType<typeof getLessonsFromSupabase>>
  >([])
  const [lessonsLoading, setLessonsLoading] = useState(true)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const isEditable = editor?.is_editable === true

  useEffect(() => {
    async function loadEditor() {
      if (isCreateMode) {
        setLoading(false)
        return
      }

      try {
        const data = (await getMyQuizEditor(
          Number(id)
        )) as StudentEditorResponse

        if (!data?.quiz || !data.version) {
          throw new Error('Quiz or editable version not found.')
        }

        const drafts = mapQuestions(data)

        setEditor(data)
        setQuestions(drafts)
        setTitle(data.version.title)
        setDescription(data.version.description ?? '')
        setPassingScore(data.version.passing_score)
        setLessonId(data.quiz.lesson_id?.toString() ?? '')
        setExpandedQuestions(
          new Set(drafts.map((question) => question.clientId))
        )
        setActiveQuestionId(drafts[0]?.clientId ?? '')
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Could not load quiz editor.'
        )
      } finally {
        setLoading(false)
      }
    }

    loadEditor()
  }, [id, isCreateMode])

  useEffect(() => {
    async function loadLessons() {
      try {
        const data = await getLessonsFromSupabase()
        setLessons(data)
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Could not load lessons.'
        )
      } finally {
        setLessonsLoading(false)
      }
    }

    loadLessons()
  }, [])

  function updateQuestion(
    clientId: string,
    updates: Partial<StudentQuestion>
  ) {
    setQuestions((current) =>
      current.map((question) =>
        question.clientId === clientId
          ? { ...question, ...updates }
          : question
      )
    )
    setSuccess('')
  }

  function updateOption(
    clientId: string,
    optionIndex: number,
    updates: Partial<StudentOption>
  ) {
    setQuestions((current) =>
      current.map((question) => {
        if (question.clientId !== clientId) return question

        return {
          ...question,
          options: question.options.map((option, index) =>
            index === optionIndex ? { ...option, ...updates } : option
          ),
        }
      })
    )
    setSuccess('')
  }

  function handleQuestionTypeChange(
    clientId: string,
    questionType: AdminQuestionType
  ) {
    setQuestions((current) =>
      current.map((question) => {
        if (question.clientId !== clientId) return question

        let options = question.options

        if (questionType === 'short_answer') {
          options = []
        } else if (questionType === 'true_false') {
          options = [
            { optionText: 'True', displayOrder: 0, isCorrect: true },
            { optionText: 'False', displayOrder: 1, isCorrect: false },
          ]
        } else if (options.length < 2) {
          options = [
            { optionText: '', displayOrder: 0, isCorrect: true },
            { optionText: '', displayOrder: 1, isCorrect: false },
          ]
        }

        return { ...question, questionType, options }
      })
    )
    setSuccess('')
  }

  function handleAddQuestion() {
    const question = createQuestion(questions.length)

    setQuestions((current) => [...current, question])
    setExpandedQuestions(
      (current) => new Set([...current, question.clientId])
    )
    setActiveQuestionId(question.clientId)
    setSuccess('')

    requestAnimationFrame(() => {
      document
        .getElementById(`question-card-${question.clientId}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }

  function handleRemoveQuestion(clientId: string) {
    if (!window.confirm('Remove this question? It will be deleted when you save.')) {
      return
    }

    const remaining = questions
      .filter((question) => question.clientId !== clientId)
      .map((question, index) => ({
        ...question,
        displayOrder: index,
        options: question.options.map((option, optionIndex) => ({
          ...option,
          displayOrder: optionIndex,
        })),
      }))

    setQuestions(remaining)
    setExpandedQuestions((current) => {
      const next = new Set(current)
      next.delete(clientId)
      return next
    })

    if (activeQuestionId === clientId) {
      setActiveQuestionId(remaining[0]?.clientId ?? '')
    }

    setSuccess('')
  }

  function handleAddOption(clientId: string) {
    setQuestions((current) =>
      current.map((question) =>
        question.clientId === clientId
          ? {
              ...question,
              options: [
                ...question.options,
                {
                  optionText: '',
                  displayOrder: question.options.length,
                  isCorrect: false,
                },
              ],
            }
          : question
      )
    )
  }

  function handleRemoveOption(clientId: string, optionIndex: number) {
    setQuestions((current) =>
      current.map((question) => {
        if (question.clientId !== clientId) return question

        const options = question.options
          .filter((_, index) => index !== optionIndex)
          .map((option, index) => ({ ...option, displayOrder: index }))

        if (options.length > 0 && !options.some((option) => option.isCorrect)) {
          options[0] = { ...options[0], isCorrect: true }
        }

        return { ...question, options }
      })
    )
  }

  function handleSelectCorrectOption(
    clientId: string,
    optionIndex: number
  ) {
    setQuestions((current) =>
      current.map((question) =>
        question.clientId === clientId
          ? {
              ...question,
              options: question.options.map((option, index) => ({
                ...option,
                isCorrect: index === optionIndex,
              })),
            }
          : question
      )
    )
  }

  function validateDetails(): string | null {
    if (!title.trim()) return 'Please enter a quiz title.'

    if (
      !Number.isInteger(passingScore) ||
      passingScore < 0 ||
      passingScore > 100
    ) {
      return 'Passing score must be a whole number between 0 and 100.'
    }

    if (
      lessonId &&
      (!Number.isInteger(Number(lessonId)) || Number(lessonId) <= 0)
    ) {
      return 'Please select a valid lesson.'
    }

    return null
  }

  function validateQuestions(
    action: 'save' | 'submit' = 'save'
    ): string | null {
    if (questions.length === 0) {
        return action === 'submit'
        ? 'Add at least one question before submitting your quiz for review.'
        : 'Add at least one question before saving.'
    }

  // Keep the rest of your existing validation logic unchanged.
    for (let index = 0; index < questions.length; index += 1) {
      const question = questions[index]

      if (!question.questionText.trim()) {
        return `Question ${index + 1}: Please enter the question text.`
      }

      if (!Number.isInteger(question.points) || question.points < 1) {
        return `Question ${index + 1}: Points must be at least 1.`
      }

      if (question.questionType !== 'short_answer') {
        if (question.options.length < 2) {
          return `Question ${index + 1}: Add at least two options.`
        }

        if (question.options.some((option) => !option.optionText.trim())) {
          return `Question ${index + 1}: Fill in every answer option.`
        }

        if (!question.options.some((option) => option.isCorrect)) {
          return `Question ${index + 1}: Select the correct answer.`
        }
      }

      if (
        question.questionType === 'true_false' &&
        question.options.length !== 2
      ) {
        return `Question ${index + 1}: True/false questions need exactly two options.`
      }
    }

    return null
  }

  function buildQuestionPayload(): SaveQuestionInput[] {
    return questions.map((question, index) => ({
      ...(question.id !== undefined ? { id: question.id } : {}),
      questionText: question.questionText.trim(),
      questionType: question.questionType,
      points: question.points,
      isRequired: question.isRequired,
      displayOrder: index,
      options: question.options.map((option, optionIndex) => ({
        ...(option.id !== undefined ? { id: option.id } : {}),
        optionText: option.optionText.trim(),
        displayOrder: optionIndex,
        isCorrect: option.isCorrect,
      })),
    }))
  }

  
async function handleSave() {
  if (!editor || !isEditable) return

  const detailsError = validateDetails()
  if (detailsError) {
    setError(detailsError)
    return
  }

  // Allow an empty question list while the student is still building.
  if (questions.length > 0) {
    const questionsError = validateQuestions()
    if (questionsError) {
      setError(questionsError)
      return
    }
  }

  try {
    setSaving(true)
    setError('')
    setSuccess('')

    await saveStudentQuizDraft({
      quizId: editor.quiz.id,
      versionId: editor.version!.id,
      title: title.trim(),
      description: description.trim() || null,
      passingScore,
      lessonId: lessonId ? Number(lessonId) : null,
      questions: buildQuestionPayload(),
    })

    const refreshed = (await getMyQuizEditor(
      editor.quiz.id
    )) as StudentEditorResponse

    const drafts = mapQuestions(refreshed)

    setEditor(refreshed)
    setQuestions(drafts)
    setTitle(refreshed.version!.title)
    setDescription(refreshed.version!.description ?? '')
    setPassingScore(refreshed.version!.passing_score)
    setLessonId(refreshed.quiz.lesson_id?.toString() ?? '')
    setExpandedQuestions(
      new Set(drafts.map((question) => question.clientId))
    )
    setActiveQuestionId(drafts[0]?.clientId ?? '')

    setSuccess('All changes saved successfully.')
  } catch (err) {
    setError(
      err instanceof Error ? err.message : 'Could not save quiz draft.'
    )
  } finally {
    setSaving(false)
  }
}


async function handleSubmitForReview() {
  if (!editor || !isEditable || !editor.version) return

  const detailsError = validateDetails()
  if (detailsError) {
    setError(detailsError)
    return
  }

  const questionsError = validateQuestions('submit')
  if (questionsError) {
    setError(questionsError)
    return
  }

  try {
    setSaving(true)
    setError('')
    setSuccess('')

    // Save the latest edits before submitting.
    await saveStudentQuizDraft({
      quizId: editor.quiz.id,
      versionId: editor.version.id,
      title: title.trim(),
      description: description.trim() || null,
      passingScore,
      lessonId: lessonId ? Number(lessonId) : null,
      questions: buildQuestionPayload(),
    })

    // Submit the saved version for admin review.
    await submitStudentQuizForReview(
      editor.quiz.id,
      editor.version.id,
    )

    // Reload so the editor reflects its pending, read-only state.
    const refreshed = (await getMyQuizEditor(
      editor.quiz.id
    )) as StudentEditorResponse

    const drafts = mapQuestions(refreshed)

    setEditor(refreshed)
    setQuestions(drafts)
    setTitle(refreshed.version!.title)
    setDescription(refreshed.version!.description ?? '')
    setPassingScore(refreshed.version!.passing_score)
    setLessonId(refreshed.quiz.lesson_id?.toString() ?? '')

    setSuccess('Your quiz has been submitted for review.')
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : 'Could not submit quiz for review.',
    )
  } finally {
    setSaving(false)
  }
}


async function handleDuplicateQuiz() {
  if (!editor) return

  const isApprovedPublished =
    editor.version?.status === 'published' &&
    editor.version.review_status === 'approved' &&
    !editor.quiz.archived_at &&
    editor.quiz.moderation_status === 'active'

  if (!isApprovedPublished) return

  try {
    setSaving(true)
    setError('')

    const created = await duplicateStudentQuiz(editor.quiz.id)

    navigate(`/my-quizzes/${created.quiz_id}/edit`)
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : 'Could not duplicate quiz.',
    )
  } finally {
    setSaving(false)
  }
}


async function handleSaveQuestions() {
  if (!editor || !isEditable) return

  const detailsError = validateDetails()
  if (detailsError) {
    setError(detailsError)
    return
  }

  const questionsError = validateQuestions()
  if (questionsError) {
    setError(questionsError)
    return
  }

  await handleSave()
}


  async function handleCreateQuiz() {
    const detailsError = validateDetails()

    if (detailsError) {
      setError(detailsError)
      return
    }

    try {
      setSaving(true)
      setError('')
      setSuccess('')

      const created = await createStudentQuiz()

      await saveStudentQuizDraft({
        quizId: created.quiz_id,
        versionId: created.version_id,
        title: title.trim(),
        description: description.trim() || null,
        passingScore,
        lessonId: lessonId ? Number(lessonId) : null,
        questions: [],
      })

      navigate(`/my-quizzes/${created.quiz_id}/edit`)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not create your quiz.'
      )
    } finally {
      setSaving(false)
    }
  }

  function toggleQuestion(clientId: string) {
    setExpandedQuestions((current) => {
      const next = new Set(current)

      if (next.has(clientId)) {
        next.delete(clientId)
      } else {
        next.add(clientId)
        setActiveQuestionId(clientId)
      }

      return next
    })
  }

  function navigateToQuestion(clientId: string) {
    setActiveQuestionId(clientId)
    setExpandedQuestions((current) => new Set([...current, clientId]))

    requestAnimationFrame(() => {
      document
        .getElementById(`question-card-${clientId}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }

  if (loading) {
    return <div className="quiz-editor-loading">Loading quiz editor...</div>
  }

  if (error && !editor && !isCreateMode) {
    return (
      <div className="quiz-editor-error">
        <p>{error}</p>
        <button onClick={() => navigate('/my-quizzes')}>
          Back to my quizzes
        </button>
      </div>
    )
  }

  if (!editor && !isCreateMode) return null

  const readOnly = !isCreateMode && !isEditable

  return (
    <div className="quiz-editor-page  student-quiz-editor-page">
      <header className="quiz-editor-header">
        <div>
          <button
            className="quiz-editor-back"
            onClick={() => navigate('/my-quizzes')}
          >
            ← Back to my quizzes
          </button>

          <h1>{isCreateMode ? 'Create quiz' : 'Edit my quiz'}</h1>

          {editor?.version && (
            <p>
              Version {editor.version.version_number} · {editor.version.status}
              {' · '}
              {editor.version.review_status.replace('_', ' ')}
            </p>
          )}
        </div>

        <div className="quiz-editor-header-actions">
            {isCreateMode ? (
                <button
                type="button"
                className="quiz-editor-save"
                onClick={handleCreateQuiz}
                disabled={saving}
                >
                {saving ? 'Creating...' : 'Create quiz'}
                </button>
            ) : (
                <>
                {isEditable && (
                    <>
                    <button
                        type="button"
                        className="quiz-editor-save"
                        onClick={handleSave}
                        disabled={saving}
                    >
                        {saving ? 'Saving...' : 'Save all changes'}
                    </button>

                    <button
                        type="button"
                        className="quiz-editor-save"
                        onClick={handleSubmitForReview}
                        disabled={saving}
                    >
                        {saving ? 'Submitting...' : 'Submit for review'}
                    </button>
                    </>
                )}

                {editor?.version?.status === 'published' &&
                    editor.version.review_status === 'approved' &&
                    !editor.quiz.archived_at &&
                    editor.quiz.moderation_status === 'active' && (
                    <button
                        type="button"
                        className="quiz-editor-save"
                        onClick={handleDuplicateQuiz}
                        disabled={saving}
                    >
                        {saving ? 'Duplicating...' : 'Duplicate quiz'}
                    </button>
                    )}
                </>
            )}
            </div>
      </header>

      {error && <div className="quiz-editor-notice">{error}</div>}
      {success && <div className="quiz-editor-success">{success}</div>}

      {editor && !isEditable && (
        <div className="quiz-editor-readonly-notice">
          <strong>This quiz is read-only.</strong>{' '}
          {editor.quiz.archived_at
            ? 'This quiz has been archived.'
            : editor.quiz.moderation_status === 'suspended'
              ? editor.quiz.suspension_reason || 'This quiz has been suspended.'
              : editor.version?.review_status === 'pending'
                ? 'This draft is waiting for review.'
                : editor.version?.review_status === 'rejected'
                  ? editor.version.review_feedback || 'This draft was rejected.'
                  : 'Only your active, unsubmitted drafts can be edited.'}
        </div>
      )}

      {editor?.version?.review_feedback && (
        <div className="quiz-editor-notice">
          <strong>Reviewer feedback:</strong> {editor.version.review_feedback}
        </div>
      )}

      <div
        className={`quiz-editor-layout ${
          !isCreateMode ? 'has-question-nav' : ''
        }`}
      >
        {!isCreateMode && (
          <nav className="quiz-editor-question-nav">
            <div className="quiz-editor-nav-heading">
              <div>
                <h2>Questions</h2>
                <p>{questions.length} total</p>
              </div>

              {isEditable && (
                <button
                  type="button"
                  className="quiz-editor-nav-add"
                  onClick={handleAddQuestion}
                  aria-label="Add question"
                >
                  +
                </button>
              )}
            </div>

            {questions.length === 0 ? (
              <p className="quiz-editor-nav-empty">No questions added yet.</p>
            ) : (
              <div className="quiz-editor-nav-list">
                {questions.map((question, index) => (
                  <button
                    type="button"
                    key={question.clientId}
                    className={`quiz-editor-nav-item ${
                      activeQuestionId === question.clientId ? 'active' : ''
                    }`}
                    onClick={() => navigateToQuestion(question.clientId)}
                  >
                    <span className="quiz-editor-nav-number">{index + 1}</span>
                    <span className="quiz-editor-nav-text">
                      <strong>{getQuestionPreview(question, index)}</strong>
                      <small>
                        {question.questionType.replace('_', ' ')} · {question.points} pt
                      </small>
                    </span>
                  </button>
                ))}
              </div>
            )}

            {isEditable && (
              <button
                type="button"
                className="quiz-editor-nav-add-full"
                onClick={handleAddQuestion}
              >
                + Add question
              </button>
            )}
          </nav>
        )}

        <main className="quiz-editor-main">
          <section className="quiz-editor-section">
            <div className="quiz-editor-section-heading">
              <div>
                <h2>Quiz information</h2>
                <p>Set up the basic information for your quiz.</p>
              </div>
            </div>

            <div className="quiz-editor-field">
              <label htmlFor="quiz-title">Quiz title</label>
              <input
                id="quiz-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter quiz title"
                disabled={readOnly}
              />
            </div>

            <div className="quiz-editor-field">
              <label htmlFor="quiz-description">Description</label>
              <textarea
                id="quiz-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what students will learn..."
                rows={4}
                disabled={readOnly}
              />
            </div>
          </section>

          {!isCreateMode && (
            <section className="quiz-editor-section">
              
                <div className="quiz-editor-section-heading">
                <div>
                    <h2>Question builder</h2>
                    <p>{questions.length} questions in this quiz.</p>
                </div>

                {isEditable && (
                    <div className="quiz-editor-question-actions">
                    <button
                        type="button"
                        className="quiz-editor-save"
                        onClick={handleSaveQuestions}
                        disabled={saving}
                    >
                        {saving ? 'Saving...' : 'Save questions'}
                    </button>

                    <button
                        type="button"
                        className="quiz-editor-add-question"
                        onClick={handleAddQuestion}
                    >
                        + Add question
                    </button>
                    </div>
                )}
                </div>


              {questions.length === 0 ? (
                <div className="quiz-editor-empty">
                  <h3>No questions yet</h3>
                  <p>Add your first question to start building this quiz.</p>
                  {isEditable && (
                    <button
                      className="quiz-editor-add-question"
                      onClick={handleAddQuestion}
                    >
                      + Add your first question
                    </button>
                  )}
                </div>
              ) : (
                <div className="quiz-editor-question-list">
                  {questions.map((question, index) => {
                    const expanded = expandedQuestions.has(question.clientId)

                    return (
                      <article
                        id={`question-card-${question.clientId}`}
                        className={`quiz-editor-question-card ${
                          activeQuestionId === question.clientId ? 'active' : ''
                        }`}
                        key={question.clientId}
                      >
                        <div className="quiz-editor-question-card-header">
                          <button
                            type="button"
                            className="quiz-editor-question-toggle"
                            onClick={() => toggleQuestion(question.clientId)}
                            aria-expanded={expanded}
                          >
                            <span className="quiz-editor-collapse-icon">
                              {expanded ? '−' : '+'}
                            </span>

                            <span className="quiz-editor-question-heading-text">
                              <strong>Question {index + 1}</strong>
                              <span>
                                {getQuestionPreview(question, index)}
                              </span>
                            </span>

                            <span className="quiz-editor-question-meta">
                              {question.points} pt
                            </span>
                          </button>

                          {isEditable && (
                            <button
                              type="button"
                              className="quiz-editor-remove-question"
                              onClick={() =>
                                handleRemoveQuestion(question.clientId)
                              }
                            >
                              Remove
                            </button>
                          )}
                        </div>

                        {expanded && (
                          <div className="quiz-editor-question-body">
                            <div className="quiz-editor-field">
                              <label>Question text</label>
                              <textarea
                                value={question.questionText}
                                onChange={(e) =>
                                  updateQuestion(question.clientId, {
                                    questionText: e.target.value,
                                  })
                                }
                                placeholder="Write your question here..."
                                rows={3}
                                disabled={readOnly}
                              />
                            </div>

                            <div className="quiz-editor-question-settings">
                              <div className="quiz-editor-field">
                                <label>Question type</label>
                                <select
                                  value={question.questionType}
                                  onChange={(e) =>
                                    handleQuestionTypeChange(
                                      question.clientId,
                                      e.target.value as AdminQuestionType
                                    )
                                  }
                                  disabled={readOnly}
                                >
                                  <option value="multiple_choice">
                                    Multiple choice
                                  </option>
                                  <option value="true_false">True / False</option>
                                  <option value="short_answer">Short answer</option>
                                </select>
                              </div>

                              <div className="quiz-editor-field">
                                <label>Points</label>
                                <input
                                  type="number"
                                  min="1"
                                  step="1"
                                  value={question.points}
                                  onChange={(e) =>
                                    updateQuestion(question.clientId, {
                                      points: Number(e.target.value),
                                    })
                                  }
                                  disabled={readOnly}
                                />
                              </div>
                            </div>

                            <label className="quiz-editor-required-toggle">
                              <input
                                type="checkbox"
                                checked={question.isRequired}
                                onChange={(e) =>
                                  updateQuestion(question.clientId, {
                                    isRequired: e.target.checked,
                                  })
                                }
                                disabled={readOnly}
                              />
                              Required question
                            </label>

                            {question.questionType === 'short_answer' ? (
                              <div className="quiz-editor-short-answer-note">
                                Students will provide a written response.
                                Answer review and grading will be handled separately.
                              </div>
                            ) : (
                              <div className="quiz-editor-options-section">
                                <div className="quiz-editor-options-heading">
                                  <div>
                                    <h4>Answer options</h4>
                                    <p>
                                      Select the radio button beside the correct answer.
                                    </p>
                                  </div>
                                </div>

                                {question.options.map((option, optionIndex) => (
                                  <div
                                    className="quiz-editor-option-row"
                                    key={
                                      option.id ??
                                      `${question.clientId}-option-${optionIndex}`
                                    }
                                  >
                                    <input
                                      type="radio"
                                      name={`correct-${question.clientId}`}
                                      checked={option.isCorrect}
                                      onChange={() =>
                                        handleSelectCorrectOption(
                                          question.clientId,
                                          optionIndex
                                        )
                                      }
                                      disabled={readOnly}
                                      aria-label={`Mark option ${optionIndex + 1} as correct`}
                                    />

                                    <input
                                      type="text"
                                      value={option.optionText}
                                      onChange={(e) =>
                                        updateOption(
                                          question.clientId,
                                          optionIndex,
                                          { optionText: e.target.value }
                                        )
                                      }
                                      placeholder={`Option ${optionIndex + 1}`}
                                      disabled={readOnly}
                                    />

                                    {option.isCorrect && (
                                      <span className="quiz-editor-correct">
                                        Correct
                                      </span>
                                    )}

                                    {isEditable &&
                                      question.questionType === 'multiple_choice' && (
                                        <button
                                          type="button"
                                          className="quiz-editor-remove-option"
                                          onClick={() =>
                                            handleRemoveOption(
                                              question.clientId,
                                              optionIndex
                                            )
                                          }
                                        >
                                          ×
                                        </button>
                                      )}
                                  </div>
                                ))}

                                {isEditable &&
                                  question.questionType === 'multiple_choice' && (
                                    <button
                                      type="button"
                                      className="quiz-editor-add-option"
                                      onClick={() =>
                                        handleAddOption(question.clientId)
                                      }
                                    >
                                      + Add option
                                    </button>
                                  )}
                              </div>
                            )}

                            {question.imageCount > 0 && (
                              <div className="quiz-editor-short-answer-note">
                                This question has {question.imageCount} attached
                                image(s). Image editing is not available in the
                                student editor yet.
                              </div>
                            )}
                          </div>
                        )}
                      </article>
                    )
                  })}
                </div>
              )}
            </section>
          )}
        </main>

        <aside className="quiz-editor-sidebar">
          <section className="quiz-editor-section">
            <h2>Quiz settings</h2>

            <div className="quiz-editor-field">
              <label htmlFor="passing-score">Passing score (%)</label>
              <input
                id="passing-score"
                type="number"
                min="0"
                max="100"
                value={passingScore}
                onChange={(e) => setPassingScore(Number(e.target.value))}
                disabled={readOnly}
              />
            </div>

            <div className="quiz-editor-field">
              <label htmlFor="lesson-id">Related lesson</label>
              <select
                id="lesson-id"
                value={lessonId}
                onChange={(e) => setLessonId(e.target.value)}
                disabled={lessonsLoading || readOnly}
              >
                <option value="">
                  {lessonsLoading
                    ? 'Loading lessons...'
                    : 'Standalone quiz (no lesson)'}
                </option>

                {lessons.map((lesson) => (
                  <option key={lesson.id} value={lesson.id}>
                    {lesson.title} — {lesson.topic}
                  </option>
                ))}
              </select>

              <small>
                Choose a lesson to connect this quiz, or leave it standalone.
              </small>
            </div>
          </section>

          {editor?.version && (
            <section className="quiz-editor-section quiz-editor-summary">
              <h2>Quiz information</h2>

              <div>
                <span>Version</span>
                <strong>{editor.version.version_number}</strong>
              </div>

              <div>
                <span>Status</span>
                <strong>{editor.version.status}</strong>
              </div>

              <div>
                <span>Review</span>
                <strong>{editor.version.review_status.replace('_', ' ')}</strong>
              </div>

              <div>
                <span>Questions</span>
                <strong>{questions.length}</strong>
              </div>
            </section>
          )}
        </aside>
      </div>

      {!isCreateMode && isEditable && (
        <div className="quiz-editor-save-explanation">
          <strong>Save draft</strong> saves quiz information, questions, options
          and correct answers together. Your draft is not submitted for review
          by saving.
        </div>
      )}
    </div>
  )
}
