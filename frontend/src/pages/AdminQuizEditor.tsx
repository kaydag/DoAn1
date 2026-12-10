
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import {
  createAdminQuiz,
  getAdminQuizEditorData,
  saveAdminQuizDetails,
  saveAdminQuizQuestions,
  uploadAdminQuestionImage,
  deleteAdminQuestionImage,
  publishAdminQuizVersion,
  archiveAdminQuiz,
createAdminQuizDraftVersion,
deleteAdminQuizDraftVersion,
} from '../services/adminQuizService'

import type {
  AdminQuizEditorData,
  AdminQuestionType,
  AdminQuestionImage,
} from '../services/adminQuizService'

import { getLessonsFromSupabase } from '../services/lessonService'
import '../styles/AdminQuizEditor.css'

type QuestionOptionDraft = {
  id?: number
  optionText: string
  displayOrder: number
  isCorrect: boolean
}

type QuestionDraft = {
  clientId: string
  id?: number
  questionText: string
  questionType: AdminQuestionType
  points: number
  isRequired: boolean
  displayOrder: number
  options: QuestionOptionDraft[]
  images: AdminQuestionImage[]
  pendingImage: File | null
  pendingImageAltText: string
}


function createQuestionDraft(displayOrder: number): QuestionDraft {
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
    images: [],
    pendingImage: null,
    pendingImageAltText: '',
  }
}

function mapQuestionsToDrafts(
  editor: AdminQuizEditorData
): QuestionDraft[] {
  return editor.questions.map((question) => ({
    clientId: `question-${question.id}`,
    id: question.id,
    questionText: question.questionText,
    questionType: question.questionType,
    points: question.points,
    isRequired: question.isRequired,
    displayOrder: question.displayOrder,
    options: question.options.map((option) => ({
      id: option.id,
      optionText: option.optionText,
      displayOrder: option.displayOrder,
      isCorrect: option.isCorrect,
    })),
    images: question.images,
    pendingImage: null,
    pendingImageAltText: '',
  }))
}

function getQuestionPreview(question: QuestionDraft, index: number) {
  return question.questionText.trim()
    ? question.questionText.trim()
    : `Question ${index + 1} (not written yet)`
}

function getQuestionSnapshot(questions: QuestionDraft[]) {
  return questions.map((question) => ({
    id: question.id ?? null,
    questionText: question.questionText,
    questionType: question.questionType,
    points: question.points,
    isRequired: question.isRequired,
    displayOrder: question.displayOrder,
    options: question.options.map((option) => ({
      id: option.id ?? null,
      optionText: option.optionText,
      displayOrder: option.displayOrder,
      isCorrect: option.isCorrect,
    })),
    images: question.images.map((image) => ({
      id: image.id,
      altText: image.altText,
    })),
    pendingImage: question.pendingImage
      ? {
          name: question.pendingImage.name,
          size: question.pendingImage.size,
          type: question.pendingImage.type,
          lastModified: question.pendingImage.lastModified,
        }
      : null,
    pendingImageAltText: question.pendingImageAltText,
  }))
}

export default function AdminQuizEditor() {
  const { id } = useParams()
  const isCreateMode = !id
  const navigate = useNavigate()

  const [editor, setEditor] = useState<AdminQuizEditorData | null>(null)
  const [questions, setQuestions] = useState<QuestionDraft[]>([])
  const [expandedQuestions, setExpandedQuestions] = useState<Set<string>>(
    new Set()
  )
  const [activeQuestionId, setActiveQuestionId] = useState('')

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [savingQuestions, setSavingQuestions] = useState(false)
  const [deletingImageId, setDeletingImageId] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [passingScore, setPassingScore] = useState(70)
  const [lessonId, setLessonId] = useState('')

  const [lessons, setLessons] = useState<
    Awaited<ReturnType<typeof getLessonsFromSupabase>>
  >([])
  const [lessonsLoading, setLessonsLoading] = useState(true)

const isPendingReview = editor?.reviewStatus === 'pending'
const isRejected = editor?.reviewStatus === 'rejected'

const isEditableDraft =
  editor?.versionStatus === 'draft' &&
  (editor.reviewStatus === 'not_submitted' ||
    editor.reviewStatus === 'approved')

const canApproveAndPublish =
  editor?.versionStatus === 'draft' && isPendingReview

  const hasUnsavedChanges = editor
  ? title.trim() !== editor.title ||
    (description.trim() || null) !== editor.description ||
    passingScore !== editor.passingScore ||
    (lessonId ? Number(lessonId) : null) !== editor.lessonId ||
    JSON.stringify(getQuestionSnapshot(questions)) !==
      JSON.stringify(
        getQuestionSnapshot(mapQuestionsToDrafts(editor))
      )
  : false

  useEffect(() => {
    async function loadEditor() {
      if (isCreateMode) {
        setLoading(false)
        return
      }

      try {
        const data = await getAdminQuizEditorData(Number(id))

        if (!data) {
          setError('Quiz not found.')
          return
        }

        const drafts = mapQuestionsToDrafts(data)

        setEditor(data)
        setQuestions(drafts)
        setExpandedQuestions(new Set(drafts.map((question) => question.clientId)))
        setActiveQuestionId(drafts[0]?.clientId ?? '')
        setTitle(data.title)
        setDescription(data.description ?? '')
        setPassingScore(data.passingScore)
        setLessonId(data.lessonId?.toString() ?? '')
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
    updates: Partial<QuestionDraft>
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
    updates: Partial<QuestionOptionDraft>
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
    const newQuestion = createQuestionDraft(questions.length)

    setQuestions((current) => [...current, newQuestion])
    setExpandedQuestions((current) =>
      new Set([...current, newQuestion.clientId])
    )
    setActiveQuestionId(newQuestion.clientId)
    setSuccess('')

    requestAnimationFrame(() => {
      document
        .getElementById(`question-card-${newQuestion.clientId}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }

  function handleNavigateToQuestion(clientId: string) {
    setActiveQuestionId(clientId)
    setExpandedQuestions((current) => new Set([...current, clientId]))

    requestAnimationFrame(() => {
      document
        .getElementById(`question-card-${clientId}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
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

  function handleRemoveQuestion(clientId: string) {
    const confirmed = window.confirm(
      'Remove this question? It will be deleted from the quiz when you save your questions.'
    )

    if (!confirmed) return

    const remaining = questions.filter(
      (question) => question.clientId !== clientId
    )

    setQuestions(
      remaining.map((question, index) => ({
        ...question,
        displayOrder: index,
        options: question.options.map((option, optionIndex) => ({
          ...option,
          displayOrder: optionIndex,
        })),
      }))
    )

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
    setSuccess('')
  }

  function handleRemoveOption(clientId: string, optionIndex: number) {
    setQuestions((current) =>
      current.map((question) => {
        if (question.clientId !== clientId) return question

        const options = question.options
          .filter((_, index) => index !== optionIndex)
          .map((option, index) => ({ ...option, displayOrder: index }))

        if (
          options.length > 0 &&
          !options.some((option) => option.isCorrect)
        ) {
          options[0] = { ...options[0], isCorrect: true }
        }

        return { ...question, options }
      })
    )
    setSuccess('')
  }

  function handleSelectCorrectOption(clientId: string, optionIndex: number) {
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
    setSuccess('')
  }

  function handleSelectImage(clientId: string, file: File | undefined) {
    if (!file) return

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif',
    ]

    if (!allowedTypes.includes(file.type)) {
      setError('Please upload a JPG, PNG, WEBP, or GIF image.')
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('Image size must not exceed 5 MB.')
      return
    }

    setError('')
    setSuccess('')
    updateQuestion(clientId, { pendingImage: file })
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

    if (lessonId && (!Number.isInteger(Number(lessonId)) || Number(lessonId) <= 0)) {
      return 'Please select a valid lesson.'
    }

    return null
  }

  function validateQuestions(): string | null {
    if (questions.length === 0) {
      return 'Add at least one question before saving.'
    }

    for (let index = 0; index < questions.length; index += 1) {
      const question = questions[index]

      if (!question.questionText.trim()) {
        return `Question ${index + 1}: Please enter the question text.`
      }

      if (!Number.isInteger(question.points) || question.points < 1) {
        return `Question ${index + 1}: Points must be a whole number of at least 1.`
      }

      if (question.questionType !== 'short_answer') {
        if (question.options.length < 2) {
          return `Question ${index + 1}: Add at least two answer options.`
        }

        if (question.options.some((option) => !option.optionText.trim())) {
          return `Question ${index + 1}: Please fill in every answer option.`
        }

        if (!question.options.some((option) => option.isCorrect)) {
          return `Question ${index + 1}: Select the correct answer.`
        }
      }

      if (
        question.questionType === 'true_false' &&
        question.options.length !== 2
      ) {
        return `Question ${index + 1}: True/false questions must have exactly two options.`
      }
    }

    return null
  }

  async function persistQuizDetails() {
    if (!editor || !isEditableDraft) {
      throw new Error('This quiz version cannot be edited.')
    }

    const validationError = validateDetails()
    if (validationError) throw new Error(validationError)

    await saveAdminQuizDetails({
      quizId: editor.quizId,
      versionId: editor.versionId,
      title,
      description,
      passingScore,
      lessonId: lessonId ? Number(lessonId) : null,
    })

    setEditor((current) =>
      current
        ? {
            ...current,
            title: title.trim(),
            description: description.trim() || null,
            passingScore,
            lessonId: lessonId ? Number(lessonId) : null,
          }
        : current
    )
  }

  async function persistQuestions() {
    if (!editor || !isEditableDraft) {
      throw new Error('This quiz version cannot be edited.')
    }

    const validationError = validateQuestions()
    if (validationError) throw new Error(validationError)

    const retainedQuestionIds = new Set(
      questions
        .map((question) => question.id)
        .filter((questionId): questionId is number => questionId !== undefined)
    )

    const removedQuestions = editor.questions.filter(
      (question) => !retainedQuestionIds.has(question.id)
    )

    for (const question of removedQuestions) {
      for (const image of question.images) {
        await deleteAdminQuestionImage(image.id)
      }
    }

    await saveAdminQuizQuestions({
      quizId: editor.quizId,
      versionId: editor.versionId,
      questions: questions.map((question, index) => ({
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
      })),
    })

        const refreshedEditor: AdminQuizEditorData | null =
      await getAdminQuizEditorData(editor.quizId)

    if (!refreshedEditor) {
      throw new Error(
        'Questions were saved, but the editor could not reload them.'
      )
    }

    // Keep a separately typed copy while uploading pending images.
    let currentEditor: AdminQuizEditorData = refreshedEditor

    setEditor(currentEditor)

    for (const draft of questions) {
      if (!draft.pendingImage) continue

      const savedQuestion:
        | AdminQuizEditorData['questions'][number]
        | undefined = currentEditor.questions.find(
        (item) => item.displayOrder === draft.displayOrder
      )

      if (!savedQuestion) {
        throw new Error(
          `Could not find the saved question for image "${draft.pendingImage.name}".`
        )
      }

      const uploadedImage = await uploadAdminQuestionImage(
        savedQuestion.id,
        draft.pendingImage,
        draft.pendingImageAltText
      )

      const nextEditor: AdminQuizEditorData = {
        ...currentEditor,
        questions: currentEditor.questions.map(
          (
            item
          ): AdminQuizEditorData['questions'][number] =>
            item.id === savedQuestion.id
              ? {
                  ...item,
                  images: [...item.images, uploadedImage],
                }
              : item
        ),
      }

      currentEditor = nextEditor
      setEditor(nextEditor)
    }

    const finalEditor = await getAdminQuizEditorData(editor.quizId)

    if (finalEditor) {
      const drafts = mapQuestionsToDrafts(finalEditor)
      setEditor(finalEditor)
      setQuestions(drafts)
      setExpandedQuestions(new Set(drafts.map((question) => question.clientId)))
      setActiveQuestionId(drafts[0]?.clientId ?? '')
    }
  }

  async function handleSaveAllChanges() {
    if (!editor || !isEditableDraft) return

    try {
      setSaving(true)
      setError('')
      setSuccess('')

      await persistQuizDetails()
      await persistQuestions()

      setSuccess('All quiz information, questions, and images saved successfully.')
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not save all quiz changes.'
      )
    } finally {
      setSaving(false)
    }
  }

  async function handlePublishQuiz() {
  if (!editor || !isEditableDraft || hasUnsavedChanges || saving || savingQuestions) {
    return
  }

  const confirmed = window.confirm(
    'Publish this quiz version? Students will be able to access the published version according to its availability settings.'
  )

  if (!confirmed) return

  try {
    setSaving(true)
    setError('')
    setSuccess('')

    await publishAdminQuizVersion(editor.quizId, editor.versionId)

    const refreshedEditor = await getAdminQuizEditorData(editor.quizId)

    if (!refreshedEditor) {
      throw new Error('Quiz was published, but the editor could not reload.')
    }

    const refreshedQuestions = mapQuestionsToDrafts(refreshedEditor)

    setEditor(refreshedEditor)
    setQuestions(refreshedQuestions)
    setTitle(refreshedEditor.title)
    setDescription(refreshedEditor.description ?? '')
    setPassingScore(refreshedEditor.passingScore)
    setLessonId(refreshedEditor.lessonId?.toString() ?? '')
    setExpandedQuestions(
      new Set(refreshedQuestions.map((question) => question.clientId))
    )
    setActiveQuestionId(refreshedQuestions[0]?.clientId ?? '')

    setSuccess('Quiz published successfully!')
  } catch (err) {
    setError(
      err instanceof Error ? err.message : 'Could not publish quiz.'
    )
  } finally {
    setSaving(false)
  }
}

async function handleApproveAndPublish() {
  if (!editor || !canApproveAndPublish || saving || savingQuestions) {
    return
  }

  const confirmed = window.confirm(
    'Approve and publish this student submission? Students will be able to access the published quiz.'
  )

  if (!confirmed) return

  try {
    setSaving(true)
    setError('')
    setSuccess('')

    await publishAdminQuizVersion(editor.quizId, editor.versionId)

    await loadSelectedVersion()

    setSuccess('Student quiz approved and published successfully!')
  } catch (err) {
    setError(
      err instanceof Error
        ? err.message
        : 'Could not approve and publish this quiz.'
    )
  } finally {
    setSaving(false)
  }
}

async function loadSelectedVersion(versionId?: number) {
  if (!editor) return

  const data = await getAdminQuizEditorData(editor.quizId, versionId)

  if (!data) {
    throw new Error('Could not load the selected quiz version.')
  }

  const drafts = mapQuestionsToDrafts(data)

  setEditor(data)
  setQuestions(drafts)
  setTitle(data.title)
  setDescription(data.description ?? '')
  setPassingScore(data.passingScore)
  setLessonId(data.lessonId?.toString() ?? '')
  setExpandedQuestions(new Set(drafts.map((q) => q.clientId)))
  setActiveQuestionId(drafts[0]?.clientId ?? '')
  setError('')
  setSuccess('')
}

async function handleSelectVersion(versionId: number) {
  if (!editor || versionId === editor.versionId) return

  if (hasUnsavedChanges) {
    const confirmed = window.confirm(
      'You have unsaved changes. Switching versions will discard them. Continue?'
    )

    if (!confirmed) return
  }

  try {
    setLoading(true)
    await loadSelectedVersion(versionId)
  } catch (err) {
    setError(
      err instanceof Error ? err.message : 'Could not switch versions.'
    )
  } finally {
    setLoading(false)
  }
}

async function handleCreateDraft() {
  if (!editor || isEditableDraft || saving) return

  const existingDraft = editor.versions.find(
    (version) => version.status === 'draft'
  )

  if (existingDraft) {
    setError(
      `Version ${existingDraft.versionNumber} is already a draft. Finish or delete it before creating another.`
    )
    return
  }

  const confirmed = window.confirm(
    `Create a new draft based on version ${editor.versionNumber}? The selected version will remain unchanged.`
  )

  if (!confirmed) return

  try {
    setSaving(true)
    setError('')
    setSuccess('')

    const newVersionId = await createAdminQuizDraftVersion(
      editor.quizId,
      editor.versionId
    )

    await loadSelectedVersion(newVersionId)

    setSuccess('New draft created. You can now edit this version.')
  } catch (err) {
    setError(
      err instanceof Error ? err.message : 'Could not create a draft.'
    )
  } finally {
    setSaving(false)
  }
}


async function handleArchiveQuiz() {
  if (!editor || editor.archivedAt || saving || hasUnsavedChanges) return

  const confirmed = window.confirm(
    'Archive this quiz? Students will no longer be able to start new attempts. The quiz and its version history will be preserved.'
  )

  if (!confirmed) return

  try {
    setSaving(true)
    setError('')
    setSuccess('')

    await archiveAdminQuiz(editor.quizId)

    await loadSelectedVersion(editor.versionId)

    setSuccess(
      'Quiz archived. Its versions and student history have been preserved.'
    )
  } catch (err) {
    setError(
      err instanceof Error ? err.message : 'Could not archive this quiz.'
    )
  } finally {
    setSaving(false)
  }
}


async function handleDeleteDraft() {
  if (!editor || !isEditableDraft || saving) return

  const confirmed = window.confirm(
    `Delete draft version ${editor.versionNumber}? This cannot be undone. Published and superseded versions will not be affected.`
  )

  if (!confirmed) return

  try {
    setSaving(true)
    setError('')
    setSuccess('')

    await deleteAdminQuizDraftVersion(editor.quizId, editor.versionId)

    // The default loader selects the remaining draft, current published,
    // or latest superseded version.
    await loadSelectedVersion()

    setSuccess('Draft deleted successfully.')
  } catch (err) {
    setError(
      err instanceof Error ? err.message : 'Could not delete this draft.'
    )
  } finally {
    setSaving(false)
  }
}

  async function handleSaveQuestions() {
    if (!editor || !isEditableDraft) return

    try {
      setSavingQuestions(true)
      setError('')
      setSuccess('')

      await persistQuestions()
      setSuccess('Questions and images saved successfully.')
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not save questions.'
      )
    } finally {
      setSavingQuestions(false)
    }
  }

  async function handleCreateQuiz() {
    const validationError = validateDetails()

    if (validationError) {
      setError(validationError)
      return
    }

    try {
      setSaving(true)
      setError('')
      setSuccess('')

      const createdQuiz = await createAdminQuiz({
        title,
        description,
        passingScore,
        lessonId: lessonId ? Number(lessonId) : null,
      })

      navigate(`/admin/quizzes/${createdQuiz.id}/edit`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create quiz.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDeleteImage(imageId: number, clientId: string) {
    const confirmed = window.confirm('Remove this image from the question?')
    if (!confirmed) return

    try {
      setDeletingImageId(imageId)
      setError('')
      setSuccess('')

      await deleteAdminQuestionImage(imageId)

      const questionToUpdate = questions.find(
        (question) => question.clientId === clientId
      )

      setQuestions((current) =>
        current.map((question) =>
          question.clientId === clientId
            ? {
                ...question,
                images: question.images.filter((image) => image.id !== imageId),
              }
            : question
        )
      )

      if (questionToUpdate?.id !== undefined) {
        const questionId = questionToUpdate.id

        setEditor((current) =>
          current
            ? {
                ...current,
                questions: current.questions.map((question) =>
                  question.id === questionId
                    ? {
                        ...question,
                        images: question.images.filter(
                          (image) => image.id !== imageId
                        ),
                      }
                    : question
                ),
              }
            : current
        )
      }

      setSuccess('Image removed successfully.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not remove the image.')
    } finally {
      setDeletingImageId(null)
    }
  }

  if (loading) {
    return <div className="quiz-editor-loading">Loading quiz editor...</div>
  }

  if (error && !editor && !isCreateMode) {
    return (
      <div className="quiz-editor-error">
        <p>{error}</p>
        <button onClick={() => navigate('/admin/quizzes')}>
          Back to quizzes
        </button>
      </div>
    )
  }

  if (!editor && !isCreateMode) return null

  return (
    <div className="quiz-editor-page">
      <header className="quiz-editor-header">
        <div>
          <button
            className="quiz-editor-back"
            onClick={() => navigate('/admin/quizzes')}
          >
            ← Back to quizzes
          </button>

          <h1>{isCreateMode ? 'Create quiz' : 'Edit quiz'}</h1>

          {editor && (
            <p>
              Version {editor.versionNumber} · {editor.versionStatus}
            </p>
          )}

          {editor && (
        <div className="quiz-editor-version-picker">
            <label htmlFor="quiz-version-select">Version history</label>

            <select
            id="quiz-version-select"
            value={editor.versionId}
            onChange={(e) => handleSelectVersion(Number(e.target.value))}
            disabled={loading || saving || savingQuestions}
            >
            {editor.versions.map((version) => (
                <option key={version.id} value={version.id}>
                Version {version.versionNumber} — {version.status}
                {version.title ? ` — ${version.title}` : ''}
                </option>
            ))}
            </select>
        </div>
        )}

          {isCreateMode && <p>Set up a new quiz for your students.</p>}
        </div>

        <div className="quiz-editor-header-actions">
            <button
                className="quiz-editor-save"
                onClick={isCreateMode ? handleCreateQuiz : handleSaveAllChanges}
                disabled={saving || savingQuestions || (!isCreateMode && !isEditableDraft)}
            >
                {saving
                ? isCreateMode
                    ? 'Creating...'
                    : 'Saving...'
                : isCreateMode
                    ? 'Create quiz'
                    : 'Save all changes'}
                </button>

                {!isCreateMode && editor && (
  <>
      {!isEditableDraft &&
        (editor.versionStatus === 'published' ||
          editor.versionStatus === 'superseded') && (
          <button
            type="button"
            className="quiz-editor-create-draft"
            onClick={handleCreateDraft}
            disabled={
              saving ||
              savingQuestions ||
              editor.versions.some((v) => v.status === 'draft')
            }
          >
            Create draft from this version
          </button>
        )}

        {isEditableDraft && (
        <button
            type="button"
            className="quiz-editor-delete-draft"
            onClick={handleDeleteDraft}
            disabled={saving || savingQuestions}
        >
            Delete draft
        </button>
        )}

        {!editor.archivedAt && (
        <button
            type="button"
            className="quiz-editor-archive"
            onClick={handleArchiveQuiz}
            disabled={saving || savingQuestions || hasUnsavedChanges}
        >
            Archive quiz
        </button>
        )}
    </>
    )}

    {!isCreateMode && isEditableDraft && (
        <div className="quiz-editor-publish-group">
        <button
            type="button"
            className="quiz-editor-publish"
            onClick={handlePublishQuiz}
            disabled={
            saving ||
            savingQuestions ||
            hasUnsavedChanges
            }
        >
            {saving ? 'Processing...' : 'Publish quiz'}
        </button>

        <small>
            {hasUnsavedChanges
            ? 'Save all changes before publishing.'
            : 'All changes saved. Ready to publish.'}
        </small>
        </div>
    )}

        {!isCreateMode && canApproveAndPublish && (
      <button
        type="button"
        className="quiz-editor-publish"
        onClick={handleApproveAndPublish}
        disabled={saving || savingQuestions}
      >
        {saving ? 'Processing...' : 'Approve & Publish'}
      </button>
    )}

    </div>
      </header>

      {!isCreateMode && isEditableDraft && (
        <div className="quiz-editor-save-explanation">
          <strong>Save all changes</strong> saves quiz information, questions,
          and selected images together. You can also save questions separately
          from the question section.
        </div>
      )}

      {error && <div className="quiz-editor-notice">{error}</div>}
      {success && <div className="quiz-editor-success">{success}</div>}
      {editor?.archivedAt && (
        <div className="quiz-editor-readonly-notice">
            <strong>This quiz is archived.</strong> It is unavailable for new student
            attempts. You can still create drafts from its existing versions.
            Publishing a draft will restore the quiz.
        </div>
      )}

      {!isCreateMode && isPendingReview && (
  <div className="quiz-editor-readonly-notice">
    <strong>Pending review.</strong> This quiz has been submitted by a
    student and is read-only until it is approved or rejected.
  </div>
)}

{!isCreateMode && isRejected && (
  <div className="quiz-editor-readonly-notice">
    <strong>Quiz rejected.</strong> This version is read-only.
  </div>
)}

{!isCreateMode &&
  !isEditableDraft &&
  !isPendingReview &&
  !isRejected && (
    <div className="quiz-editor-readonly-notice">
      This version is not an editable draft. Create a new draft
      version before making changes.
    </div>
  )}

      <div className={`quiz-editor-layout ${!isCreateMode ? 'has-question-nav' : ''}`}>
        {!isCreateMode && (
          <nav className="quiz-editor-question-nav">
            <div className="quiz-editor-nav-heading">
              <div>
                <h2>Questions</h2>
                <p>{questions.length} total</p>
              </div>
              {isEditableDraft && (
                <button
                  type="button"
                  className="quiz-editor-nav-add"
                  onClick={handleAddQuestion}
                  aria-label="Add question"
                  title="Add question"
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
                    onClick={() => handleNavigateToQuestion(question.clientId)}
                  >
                    <span className="quiz-editor-nav-number">{index + 1}</span>
                    <span className="quiz-editor-nav-text">
                      <strong>{getQuestionPreview(question, index)}</strong>
                      <small>
                        {question.questionType === 'multiple_choice'
                          ? 'Multiple choice'
                          : question.questionType === 'true_false'
                            ? 'True / False'
                            : 'Short answer'}
                        {' · '}
                        {question.points} pt
                      </small>
                    </span>
                  </button>
                ))}
              </div>
            )}

            {isEditableDraft && (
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
                <p>Set up the basic information for this quiz.</p>
              </div>
            </div>

            <div className="quiz-editor-field">
              <label htmlFor="quiz-title">Quiz title</label>
              <input
                id="quiz-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter quiz title"
                disabled={!isCreateMode && !isEditableDraft}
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
                disabled={!isCreateMode && !isEditableDraft}
              />
            </div>
          </section>

          {!isCreateMode && editor && (
            <section className="quiz-editor-section">
              <div className="quiz-editor-section-heading">
                <div>
                  <h2>Question builder</h2>
                  <p>
                    {questions.length} questions. Select a question on the left
                    to jump to it.
                  </p>
                </div>

                {isEditableDraft && (
                  <button
                    type="button"
                    className="quiz-editor-add-question"
                    onClick={handleAddQuestion}
                  >
                    + Add question
                  </button>
                )}
              </div>

              {questions.length === 0 ? (
                <div className="quiz-editor-empty">
                  <h3>No questions yet</h3>
                  <p>Add your first question to start building this quiz.</p>
                  {isEditableDraft && (
                    <button
                      type="button"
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
                    const isExpanded = expandedQuestions.has(question.clientId)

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
                            aria-expanded={isExpanded}
                          >
                            <span className="quiz-editor-collapse-icon">
                              {isExpanded ? '−' : '+'}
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

                          {isEditableDraft && (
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

                        {isExpanded && (
                          <div className="quiz-editor-question-body">
                            <div className="quiz-editor-field">
                              <label htmlFor={`question-text-${question.clientId}`}>
                                Question text
                              </label>
                              <textarea
                                id={`question-text-${question.clientId}`}
                                value={question.questionText}
                                onChange={(e) =>
                                  updateQuestion(question.clientId, {
                                    questionText: e.target.value,
                                  })
                                }
                                placeholder="Write your question here..."
                                rows={3}
                                disabled={!isEditableDraft}
                              />
                            </div>

                            <div className="quiz-editor-question-settings">
                              <div className="quiz-editor-field">
                                <label htmlFor={`question-type-${question.clientId}`}>
                                  Question type
                                </label>
                                <select
                                  id={`question-type-${question.clientId}`}
                                  value={question.questionType}
                                  onChange={(e) =>
                                    handleQuestionTypeChange(
                                      question.clientId,
                                      e.target.value as AdminQuestionType
                                    )
                                  }
                                  disabled={!isEditableDraft}
                                >
                                  <option value="multiple_choice">
                                    Multiple choice
                                  </option>
                                  <option value="true_false">True / False</option>
                                  <option value="short_answer">Short answer</option>
                                </select>
                              </div>

                              <div className="quiz-editor-field">
                                <label htmlFor={`question-points-${question.clientId}`}>
                                  Points
                                </label>
                                <input
                                  id={`question-points-${question.clientId}`}
                                  type="number"
                                  min="1"
                                  step="1"
                                  value={question.points}
                                  onChange={(e) =>
                                    updateQuestion(question.clientId, {
                                      points: Number(e.target.value),
                                    })
                                  }
                                  disabled={!isEditableDraft}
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
                                disabled={!isEditableDraft}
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
                                      disabled={!isEditableDraft}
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
                                      disabled={!isEditableDraft}
                                    />

                                    {option.isCorrect && (
                                      <span className="quiz-editor-correct">
                                        Correct
                                      </span>
                                    )}

                                    {isEditableDraft &&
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
                                          aria-label={`Remove option ${optionIndex + 1}`}
                                        >
                                          ×
                                        </button>
                                      )}
                                  </div>
                                ))}

                                {isEditableDraft &&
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

                            <div className="quiz-editor-images-section">
                              <h4>Question images</h4>

                              {question.images.length > 0 && (
                                <div className="quiz-editor-image-list">
                                  {question.images.map((image) => (
                                    <div
                                      className="quiz-editor-image-item"
                                      key={image.id}
                                    >
                                      {image.signedUrl ? (
                                        <img
                                          src={image.signedUrl}
                                          alt={image.altText || 'Question attachment'}
                                        />
                                      ) : (
                                        <div className="quiz-editor-image-placeholder">
                                          Image preview unavailable
                                        </div>
                                      )}

                                      <div className="quiz-editor-image-info">
                                        <span>
                                          {image.altText || 'Question image'}
                                        </span>

                                        {isEditableDraft && (
                                          <button
                                            type="button"
                                            className="quiz-editor-remove-image"
                                            onClick={() =>
                                              handleDeleteImage(
                                                image.id,
                                                question.clientId
                                              )
                                            }
                                            disabled={deletingImageId === image.id}
                                          >
                                            {deletingImageId === image.id
                                              ? 'Removing...'
                                              : 'Remove'}
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}

                              {question.pendingImage && (
                                <div className="quiz-editor-pending-image">
                                  <span>
                                    Selected: {question.pendingImage.name}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateQuestion(question.clientId, {
                                        pendingImage: null,
                                        pendingImageAltText: '',
                                      })
                                    }
                                    disabled={!isEditableDraft}
                                  >
                                    Remove selection
                                  </button>
                                </div>
                              )}

                              {isEditableDraft && (
                                <div className="quiz-editor-image-upload">
                                  <label
                                    htmlFor={`question-image-${question.clientId}`}
                                  >
                                    + Choose image
                                  </label>
                                  <input
                                    id={`question-image-${question.clientId}`}
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp,image/gif"
                                    onChange={(e) =>
                                      handleSelectImage(
                                        question.clientId,
                                        e.target.files?.[0]
                                      )
                                    }
                                  />

                                  {question.pendingImage && (
                                    <input
                                      type="text"
                                      value={question.pendingImageAltText}
                                      onChange={(e) =>
                                        updateQuestion(question.clientId, {
                                          pendingImageAltText: e.target.value,
                                        })
                                      }
                                      placeholder="Image description (optional)"
                                      aria-label="Image description"
                                    />
                                  )}

                                  <small>
                                    JPG, PNG, WEBP or GIF. Maximum 5 MB.
                                    Images upload when you save questions.
                                  </small>
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </article>
                    )
                  })}
                </div>
              )}

              {isEditableDraft && questions.length > 0 && (
                <div className="quiz-editor-question-actions">
                  <button
                    type="button"
                    className="quiz-editor-add-question secondary"
                    onClick={handleAddQuestion}
                    disabled={savingQuestions || saving}
                  >
                    + Add another question
                  </button>

                  <button
                    type="button"
                    className="quiz-editor-save-questions"
                    onClick={handleSaveQuestions}
                    disabled={savingQuestions || saving}
                  >
                    {savingQuestions ? 'Saving questions...' : 'Save questions'}
                  </button>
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
                disabled={!isCreateMode && !isEditableDraft}
              />
            </div>

            <div className="quiz-editor-field">
              <label htmlFor="lesson-id">Related lesson</label>
              <select
                id="lesson-id"
                value={lessonId}
                onChange={(e) => setLessonId(e.target.value)}
                disabled={lessonsLoading || (!isCreateMode && !isEditableDraft)}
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

          {editor && (
            <section className="quiz-editor-section quiz-editor-summary">
              <h2>Version information</h2>

              <div>
                <span>Version</span>
                <strong>{editor.versionNumber}</strong>
              </div>

              <div>
                <span>Status</span>
                <strong>{editor.versionStatus}</strong>
              </div>

              <div>
                <span>Questions</span>
                <strong>{questions.length}</strong>
              </div>
            </section>
          )}
        </aside>
      </div>
    </div>
  )
}
