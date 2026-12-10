import { supabase } from '../lib/supabase'

// ========================================
// TYPES
// ========================================

export type AdminQuizStatus = 'published' | 'draft' | 'archived'

export type AdminQuizReviewStatus =
  | 'not_submitted'
  | 'pending'
  | 'approved'
  | 'rejected'

export type AdminQuizModerationStatus = 'active' | 'suspended'

export type AdminQuiz = {
  id: number
  lessonId: number | null
  title: string
  description: string | null
  passingScore: number
  status: AdminQuizStatus
  versionId: number | null
  versionNumber: number | null
  questionCount: number
  acceptingAttempts: boolean
  createdAt: string
  archivedAt: string | null
  reviewStatus: AdminQuizReviewStatus
  createdBy: string | null
  moderationStatus: AdminQuizModerationStatus
  suspensionReason: string | null
}

export type AdminQuizStats = {
  totalQuizzes: number
  publishedQuizzes: number
  draftQuizzes: number
  totalQuestions: number
}

export type AdminQuizQuery = {
  search?: string
  status?: AdminQuizStatus | 'all'
  page?: number
  pageSize?: number
}

export type AdminQuizResponse = {
  data: AdminQuiz[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

export type CreateQuizInput = {
  title: string
  description?: string
  passingScore: number
  lessonId?: number | null
}

// ========================================
// INTERNAL TYPES
// ========================================

type QuizRow = {
  id: number
  lesson_id: number | null
  created_at: string
  archived_at: string | null
  accepting_attempts: boolean
  current_published_version_id: number | null
  created_by: string | null
  moderation_status: AdminQuizModerationStatus
  suspension_reason: string | null
  creator_role: string | null
}

type QuizVersionRow = {
  id: number
  quiz_id: number
  version_number: number
  title: string
  description: string | null
  passing_score: number
  status: string
  review_status: AdminQuizReviewStatus
  created_at: string
  created_by: string | null
  creator_role: string | null
}

type QuestionRow = {
  id: number
  quiz_version_id: number
}

// ========================================
// INTERNAL HELPERS
// ========================================

function throwSupabaseError(error: { message: string }) {
  throw new Error(error.message)
}

/**
 * Admins may edit only approved draft versions.
 *
 * This prevents the ordinary admin editor from modifying:
 * - Published versions
 * - Superseded versions
 * - Student drafts that have not been submitted
 * - Pending student submissions
 * - Rejected student submissions
 *
 * Archived and suspended quizzes are also read-only here.
 */
async function assertAdminEditableVersion(
  quizId: number,
  versionId: number
): Promise<void> {
  const { data: version, error: versionError } = await supabase
    .from('quiz_versions')
    .select('id, quiz_id, status, review_status')
    .eq('id', versionId)
    .eq('quiz_id', quizId)
    .maybeSingle()

  if (versionError) throwSupabaseError(versionError)

  console.log('[Admin quiz edit] Version:', version)

  if (!version) {
    throw new Error('Quiz version not found.')
  }

  const { data: quiz, error: quizError } = await supabase
    .from('quizzes')
    .select('id, archived_at, moderation_status')
    .eq('id', quizId)
    .maybeSingle()

  if (quizError) throwSupabaseError(quizError)

  console.log('[Admin quiz edit] Quiz:', quiz)

  if (!quiz) {
    throw new Error('Quiz not found.')
  }

  if (version.status !== 'draft') {
    throw new Error(`Cannot edit: version status is "${version.status}", not "draft".`)
  }

  if (version.review_status !== 'approved') {
    throw new Error(`Cannot edit: review status is "${version.review_status}", not "approved".`)
  }

  if (quiz.archived_at) {
    throw new Error('Archived quizzes cannot be edited.')
  }

  if (quiz.moderation_status === 'suspended') {
    throw new Error('Suspended quizzes cannot be edited.')
  }
}

// ========================================
// FETCH QUIZ DATA
// ========================================

async function fetchQuizData() {
  const { data: quizData, error: quizError } = await supabase
    .from('quizzes')
    .select(
      `
        id,
        lesson_id,
        created_at,
        archived_at,
        accepting_attempts,
        current_published_version_id,
        created_by,
        moderation_status,
        suspension_reason
      `
    )
    .order('created_at', { ascending: false })

  if (quizError) throwSupabaseError(quizError)

  const quizzes = (quizData ?? []) as QuizRow[]

  if (quizzes.length === 0) {
    return {
      quizzes,
      versions: [] as QuizVersionRow[],
      questions: [] as QuestionRow[],
    }
  }

  const { data: versionData, error: versionError } = await supabase
    .from('quiz_versions')
    .select(
      `
        id,
        quiz_id,
        version_number,
        title,
        description,
        passing_score,
        status,
        review_status,
        created_at,
        created_by
      `
    )
    .in(
      'quiz_id',
      quizzes.map((quiz) => quiz.id)
    )
    .order('version_number', { ascending: false })

  if (versionError) throwSupabaseError(versionError)

  const rawVersions = versionData ?? []

  if (rawVersions.length === 0) {
    return {
      quizzes,
      versions: [] as QuizVersionRow[],
      questions: [] as QuestionRow[],
    }
  }

  // Look up both quiz creators and version creators.
  const creatorIds = [
    ...new Set(
      [
        ...quizzes.map((quiz) => quiz.created_by),
        ...rawVersions.map((version) => version.created_by),
      ].filter((id): id is string => id !== null)
    ),
  ]

  let roleMap = new Map<string, string>()

  if (creatorIds.length > 0) {
    const { data: profileData, error: profileError } = await supabase
      .from('profiles')
      .select('id, role')
      .in('id', creatorIds)

    if (profileError) throwSupabaseError(profileError)

    roleMap = new Map(
      (profileData ?? []).map((profile) => [
        profile.id,
        profile.role,
      ])
    )
  }

  // Map each quiz ID to the role of its original creator.
  const quizCreatorRoleMap = new Map(
    quizzes.map((quiz) => [
      quiz.id,
      quiz.created_by
        ? roleMap.get(quiz.created_by) ?? null
        : null,
    ])
  )

  // Resolve version creator roles.
  // Older versions may have no created_by, so fall back to the quiz creator.
  const versions: QuizVersionRow[] = rawVersions.map((version) => ({
    ...version,
    review_status: version.review_status ?? 'not_submitted',
    creator_role: version.created_by
      ? roleMap.get(version.created_by) ?? null
      : quizCreatorRoleMap.get(version.quiz_id) ?? null,
  })) as QuizVersionRow[]

  const { data: questionData, error: questionError } = await supabase
    .from('questions')
    .select('id, quiz_version_id')
    .in(
      'quiz_version_id',
      versions.map((version) => version.id)
    )

  if (questionError) throwSupabaseError(questionError)

  return {
    quizzes,
    versions,
    questions: (questionData ?? []) as QuestionRow[],
  }
}

// ========================================
// MAP DATABASE ROWS
// ========================================

function mapAdminQuiz(
  quiz: QuizRow,
  versions: QuizVersionRow[],
  questions: QuestionRow[]
): AdminQuiz | null {
  const quizVersions = versions.filter(
    (version) => version.quiz_id === quiz.id
  )

  const publishedVersion = quizVersions.find(
    (version) => version.id === quiz.current_published_version_id
  )

  const pendingDraft = quizVersions.find(
    (version) =>
      version.status === 'draft' &&
      version.review_status === 'pending'
  )

  // Admin-created drafts are approved and do not need student review.
  const adminDraft = quizVersions
    .filter(
      (version) =>
        version.status === 'draft' &&
        version.review_status === 'approved'
    )
    .sort((a, b) => b.version_number - a.version_number)[0]

  // Never display a student's private, unsubmitted draft.
  const displayedVersion =
    pendingDraft ?? adminDraft ?? publishedVersion

  // Hide active quiz identities with no admin-visible version.
  if (!displayedVersion && !quiz.archived_at) {
    return null
  }

  const questionCount = displayedVersion
    ? questions.filter(
        (question) =>
          question.quiz_version_id === displayedVersion.id
      ).length
    : 0

  let status: AdminQuizStatus = 'draft'

  if (quiz.archived_at) {
    status = 'archived'
  } else if (publishedVersion) {
    status = 'published'
  }

  return {
    id: quiz.id,
    lessonId: quiz.lesson_id,
    title: displayedVersion?.title ?? 'Untitled quiz',
    description: displayedVersion?.description ?? null,
    passingScore: displayedVersion?.passing_score ?? 0,
    status,
    versionId: displayedVersion?.id ?? null,
    versionNumber: displayedVersion?.version_number ?? null,
    questionCount,
    acceptingAttempts: quiz.accepting_attempts,
    createdAt: quiz.created_at,
    archivedAt: quiz.archived_at,
    reviewStatus: displayedVersion?.review_status ?? 'not_submitted',
    createdBy: quiz.created_by,
    moderationStatus: quiz.moderation_status,
    suspensionReason: quiz.suspension_reason,
  }
}

// ========================================
// QUIZ STATISTICS
// ========================================

export async function getAdminQuizStats(): Promise<AdminQuizStats> {
  const { quizzes, versions, questions } = await fetchQuizData()

  const visibleQuizzes = quizzes
    .map((quiz) => mapAdminQuiz(quiz, versions, questions))
    .filter((quiz): quiz is AdminQuiz => quiz !== null)

  const activeQuizzes = visibleQuizzes.filter(
    (quiz) => !quiz.archivedAt
  )

  const publishedQuizzes = activeQuizzes.filter(
    (quiz) => quiz.status === 'published'
  )

  const draftQuizzes = activeQuizzes.filter(
    (quiz) => quiz.status === 'draft'
  )

  const visibleVersionIds = new Set(
    activeQuizzes
      .map((quiz) => quiz.versionId)
      .filter((id): id is number => id !== null)
  )

  const totalQuestions = questions.filter((question) =>
    visibleVersionIds.has(question.quiz_version_id)
  ).length

  return {
    totalQuizzes: activeQuizzes.length,
    publishedQuizzes: publishedQuizzes.length,
    draftQuizzes: draftQuizzes.length,
    totalQuestions,
  }
}

// ========================================
// QUIZ LIST
// ========================================

export async function getAdminQuizzes(
  query: AdminQuizQuery = {}
): Promise<AdminQuizResponse> {
  const {
    search = '',
    status = 'all',
    page = 1,
    pageSize = 6,
  } = query

  const { quizzes, versions, questions } = await fetchQuizData()

  let filtered = quizzes
    .map((quiz) => mapAdminQuiz(quiz, versions, questions))
    .filter((quiz): quiz is AdminQuiz => quiz !== null)

  const normalizedSearch = search.trim().toLowerCase()

  if (normalizedSearch) {
    filtered = filtered.filter((quiz) =>
      quiz.title.toLowerCase().includes(normalizedSearch)
    )
  }

  if (status !== 'all') {
    filtered = filtered.filter(
      (quiz) => quiz.status === status
    )
  }

  filtered.sort(
    (a, b) =>
      new Date(b.createdAt).getTime() -
      new Date(a.createdAt).getTime()
  )

  const total = filtered.length
  const safePageSize = Math.max(1, pageSize)
  const totalPages = Math.ceil(total / safePageSize)

  const safePage = Math.min(
    Math.max(1, page),
    Math.max(1, totalPages)
  )

  const startIndex = (safePage - 1) * safePageSize

  return {
    data: filtered.slice(startIndex, startIndex + safePageSize),
    total,
    page: safePage,
    pageSize: safePageSize,
    totalPages,
  }
}

// ========================================
// FETCH ONE QUIZ
// ========================================

export async function getAdminQuizById(
  id: number
): Promise<AdminQuiz | null> {
  const { quizzes, versions, questions } = await fetchQuizData()

  const quiz = quizzes.find((item) => item.id === id)

  if (!quiz) return null

  return mapAdminQuiz(quiz, versions, questions)
}

// ========================================
// CREATE QUIZ
// ========================================

export async function createAdminQuiz(
  input: CreateQuizInput
): Promise<AdminQuiz> {
  const title = input.title.trim()

  if (!title) {
    throw new Error('Quiz title is required.')
  }

  if (
    !Number.isInteger(input.passingScore) ||
    input.passingScore < 0 ||
    input.passingScore > 100
  ) {
    throw new Error('Passing score must be between 0 and 100.')
  }

  if (
    input.lessonId !== undefined &&
    input.lessonId !== null &&
    (!Number.isInteger(input.lessonId) || input.lessonId <= 0)
  ) {
    throw new Error('Invalid lesson ID.')
  }

  const { data: quizData, error: quizError } = await supabase
    .from('quizzes')
    .insert({
      lesson_id: input.lessonId ?? null,
      accepting_attempts: false,
    })
    .select(
      `
        id,
        lesson_id,
        created_at,
        archived_at,
        accepting_attempts,
        current_published_version_id,
        created_by,
        moderation_status,
        suspension_reason
      `
    )
    .single()

  if (quizError) throwSupabaseError(quizError)

  const quiz = quizData as QuizRow

  const { error: versionError } = await supabase
    .from('quiz_versions')
    .insert({
      quiz_id: quiz.id,
      version_number: 1,
      title,
      description: input.description?.trim() || null,
      passing_score: input.passingScore,
      status: 'draft',
      review_status: 'approved',
    })

  if (versionError) {
    // Quiz identities must never be physically deleted.
    // Preserve the identity by archiving it if draft creation fails.
    const { error: archiveError } = await supabase
      .from('quizzes')
      .update({
        archived_at: new Date().toISOString(),
      })
      .eq('id', quiz.id)

    if (archiveError) {
      throw new Error(
        `Could not create the first draft: ${versionError.message}. ` +
        `The quiz identity could not be archived either (ID: ${quiz.id}): ` +
        archiveError.message
      )
    }

    throw new Error(
      `Could not create the first draft. ` +
      `The quiz identity was preserved and archived (ID: ${quiz.id}). ` +
      versionError.message
    )
  }

  const createdQuiz = await getAdminQuizById(quiz.id)

  if (!createdQuiz) {
    throw new Error('Quiz was created but could not be loaded.')
  }

  return createdQuiz
}

// ========================================
// QUIZ EDITOR TYPES
// ========================================

export type AdminQuestionType =
  | 'multiple_choice'
  | 'true_false'
  | 'short_answer'

export type AdminQuestionOption = {
  id: number
  questionId: number
  optionText: string
  displayOrder: number
  isCorrect: boolean
}

export type AdminQuestionImage = {
  id: number
  storagePath: string
  altText: string | null
  displayOrder: number
  signedUrl: string | null
}

export type AdminQuestion = {
  id: number
  questionText: string
  questionType: AdminQuestionType
  displayOrder: number
  points: number
  isRequired: boolean
  options: AdminQuestionOption[]
  images: AdminQuestionImage[]
}

export type AdminQuizVersionSummary = {
  id: number
  versionNumber: number
  title: string
  status: string
  reviewStatus: AdminQuizReviewStatus
  createdAt: string
}

export type AdminQuizEditorData = {
  quizId: number
  versionId: number
  versionNumber: number
  title: string
  description: string | null
  passingScore: number
  versionStatus: string
  reviewStatus: AdminQuizReviewStatus
  createdBy: string | null
  lessonId: number | null
  archivedAt: string | null
  acceptingAttempts: boolean
  moderationStatus: AdminQuizModerationStatus
  suspensionReason: string | null
  versions: AdminQuizVersionSummary[]
  questions: AdminQuestion[]
}

// ========================================
// LOAD QUIZ EDITOR DATA
// ========================================


export async function getAdminQuizEditorData(
  quizId: number,
  requestedVersionId?: number
): Promise<AdminQuizEditorData | null> {
  const { data: quizData, error: quizError } = await supabase
    .from('quizzes')
    .select(`
      id,
      lesson_id,
      archived_at,
      accepting_attempts,
      current_published_version_id,
      created_by,
      moderation_status,
      suspension_reason
    `)
    .eq('id', quizId)
    .maybeSingle()

  if (quizError) throwSupabaseError(quizError)
  if (!quizData) return null

  const { data: versionData, error: versionError } = await supabase
    .from('quiz_versions')
    .select(`
      id,
      quiz_id,
      version_number,
      title,
      description,
      passing_score,
      status,
      review_status,
      created_at,
      created_by
    `)
    .eq('quiz_id', quizId)
    .order('version_number', { ascending: false })

  if (versionError) throwSupabaseError(versionError)

  const versions = (versionData ?? []) as QuizVersionRow[]

  // Look up both the quiz creator and version creators.
  const creatorIds = [
    ...new Set(
      [
        quizData.created_by,
        ...versions.map((item) => item.created_by),
      ].filter((id): id is string => id !== null)
    ),
  ]

  let roleMap = new Map<string, string>()

  if (creatorIds.length > 0) {
    const { data: profileData, error: profileError } = await supabase
      .from('profiles')
      .select('id, role')
      .in('id', creatorIds)

    if (profileError) throwSupabaseError(profileError)

    roleMap = new Map<string, string>(
      (profileData ?? []).map((profile) => [
        profile.id,
        profile.role,
      ])
    )
  }

  // Older versions may have no creator ID.
  // Fall back to the original quiz creator's role in that case.
  const quizCreatorRole = quizData.created_by
    ? roleMap.get(quizData.created_by) ?? null
    : null

  for (const item of versions) {
    item.creator_role = item.created_by
      ? roleMap.get(item.created_by) ?? null
      : quizCreatorRole

    item.review_status = item.review_status ?? 'not_submitted'
  }

  const pendingDraft = versions.find(
    (item) =>
      item.status === 'draft' &&
      item.review_status === 'pending'
  )

  // Include approved admin drafts and legacy admin drafts.
  const adminDraft = versions
    .filter(
      (item) =>
        item.status === 'draft' &&
        (
          item.review_status === 'approved' ||
          (
            item.review_status === 'not_submitted' &&
            item.creator_role === 'admin'
          )
        )
    )
    .sort((a, b) => b.version_number - a.version_number)[0]

  const publishedVersion = versions.find(
    (item) =>
      item.id === quizData.current_published_version_id
  )

  let version: QuizVersionRow | undefined

  if (requestedVersionId !== undefined) {
    version = versions.find(
      (item) => item.id === requestedVersionId
    )

    if (!version) {
      throw new Error(
        'The requested version does not belong to this quiz.'
      )
    }

    // Admins must not open a student's private, unsubmitted draft.
    if (
      version.status === 'draft' &&
      version.review_status === 'not_submitted' &&
      version.creator_role !== 'admin'
    ) {
      throw new Error(
        'This draft has not been submitted for review.'
      )
    }
  } else {
    version =
      pendingDraft ??
      adminDraft ??
      publishedVersion
  }

  if (!version) {
    throw new Error('This quiz has no available version.')
  }

  const { data: questionData, error: questionError } = await supabase
    .from('questions')
    .select(`
      id,
      question_text,
      question_type,
      display_order,
      points,
      is_required
    `)
    .eq('quiz_version_id', version.id)
    .order('display_order', { ascending: true })

  if (questionError) throwSupabaseError(questionError)

  const questions = questionData ?? []
  const questionIds = questions.map((question) => question.id)

  let options: {
    id: number
    question_id: number
    option_text: string
    display_order: number
  }[] = []

  let correctAnswers: {
    question_id: number
    option_id: number
  }[] = []

  let images: {
    id: number
    question_id: number
    storage_path: string
    alt_text: string | null
    display_order: number
  }[] = []

  if (questionIds.length > 0) {
    const [
      optionsResult,
      answersResult,
      imagesResult,
    ] = await Promise.all([
      supabase
        .from('question_options')
        .select('id, question_id, option_text, display_order')
        .in('question_id', questionIds)
        .order('display_order', { ascending: true }),

      supabase
        .from('question_correct_answers')
        .select('question_id, option_id')
        .in('question_id', questionIds),

      supabase
        .from('question_images')
        .select(`
          id,
          question_id,
          storage_path,
          alt_text,
          display_order
        `)
        .in('question_id', questionIds)
        .order('display_order', { ascending: true }),
    ])

    if (optionsResult.error) throwSupabaseError(optionsResult.error)
    if (answersResult.error) throwSupabaseError(answersResult.error)
    if (imagesResult.error) throwSupabaseError(imagesResult.error)

    options = optionsResult.data ?? []
    correctAnswers = answersResult.data ?? []
    images = imagesResult.data ?? []
  }

  const mappedQuestions: AdminQuestion[] = await Promise.all(
    questions.map(async (question) => {
      const questionOptions = options
        .filter((option) => option.question_id === question.id)
        .map((option) => ({
          id: option.id,
          questionId: option.question_id,
          optionText: option.option_text,
          displayOrder: option.display_order,
          isCorrect: correctAnswers.some(
            (answer) =>
              answer.question_id === question.id &&
              answer.option_id === option.id
          ),
        }))

      const questionImages = await Promise.all(
        images
          .filter((image) => image.question_id === question.id)
          .map(async (image) => {
            const { data: signedData, error: signedError } =
              await supabase.storage
                .from('quiz-images')
                .createSignedUrl(image.storage_path, 3600)

            return {
              id: image.id,
              storagePath: image.storage_path,
              altText: image.alt_text,
              displayOrder: image.display_order,
              signedUrl: signedError ? null : signedData.signedUrl,
            }
          })
      )

      return {
        id: question.id,
        questionText: question.question_text,
        questionType: question.question_type as AdminQuestionType,
        displayOrder: question.display_order,
        points: question.points,
        isRequired: question.is_required,
        options: questionOptions,
        images: questionImages,
      }
    })
  )

  return {
    quizId: quizData.id,
    versionId: version.id,
    versionNumber: version.version_number,
    title: version.title,
    description: version.description,
    passingScore: version.passing_score,
    versionStatus: version.status,
    reviewStatus: version.review_status,
    createdBy: quizData.created_by,
    archivedAt: quizData.archived_at,
    lessonId: quizData.lesson_id,
    acceptingAttempts: quizData.accepting_attempts,
    moderationStatus: quizData.moderation_status,
    suspensionReason: quizData.suspension_reason,

    // Hide private student drafts from admin version history.
    versions: versions
      .filter(
        (item) =>
          !(
            item.status === 'draft' &&
            item.review_status === 'not_submitted' &&
            item.creator_role !== 'admin'
          )
      )
      .map((item) => ({
        id: item.id,
        versionNumber: item.version_number,
        title: item.title,
        status: item.status,
        reviewStatus: item.review_status,
        createdAt: item.created_at,
      })),

    questions: mappedQuestions,
  }
}


// ========================================
// SAVE QUESTION TYPES
// ========================================

export type SaveQuestionInput = {
  id?: number
  questionText: string
  questionType: AdminQuestionType
  points: number
  isRequired: boolean
  displayOrder: number
  options: {
    id?: number
    optionText: string
    displayOrder: number
    isCorrect: boolean
  }[]
}

export type SaveQuizQuestionsInput = {
  quizId: number
  versionId: number
  questions: SaveQuestionInput[]
}

// ========================================
// SAVE QUESTIONS
// ========================================

export async function saveAdminQuizQuestions(
  input: SaveQuizQuestionsInput
): Promise<void> {
  await assertAdminEditableVersion(input.quizId, input.versionId)

  // Validate all questions before changing anything.
  for (const [index, question] of input.questions.entries()) {
    if (!question.questionText.trim()) {
      throw new Error(`Question ${index + 1} needs question text.`)
    }

    if (!Number.isInteger(question.points) || question.points < 1) {
      throw new Error(`Question ${index + 1} must have at least 1 point.`)
    }

    if (
      !Number.isInteger(question.displayOrder) ||
      question.displayOrder < 0
    ) {
      throw new Error(
        `Question ${index + 1} has an invalid display order.`
      )
    }

    if (
      !['multiple_choice', 'true_false', 'short_answer'].includes(
        question.questionType
      )
    ) {
      throw new Error(
        `Question ${index + 1} has an invalid question type.`
      )
    }

    if (question.questionType === 'multiple_choice') {
      if (question.options.length < 2) {
        throw new Error(
          `Question ${index + 1} needs at least 2 options.`
        )
      }

      if (!question.options.some((option) => option.isCorrect)) {
        throw new Error(
          `Question ${index + 1} needs a correct answer.`
        )
      }
    }

    if (question.questionType === 'true_false') {
      if (question.options.length !== 2) {
        throw new Error(
          `True/false question ${index + 1} must have exactly 2 options.`
        )
      }

      if (
        question.options.filter((option) => option.isCorrect).length !== 1
      ) {
        throw new Error(
          `True/false question ${index + 1} must have exactly 1 correct answer.`
        )
      }
    }

    if (
      question.questionType === 'short_answer' &&
      question.options.length > 0
    ) {
      throw new Error(
        `Short-answer question ${index + 1} must not have answer options.`
      )
    }

    for (const option of question.options) {
      if (!option.optionText.trim()) {
        throw new Error(`Question ${index + 1} has an empty option.`)
      }

      if (
        !Number.isInteger(option.displayOrder) ||
        option.displayOrder < 0
      ) {
        throw new Error(
          `Question ${index + 1} has an invalid option order.`
        )
      }
    }
  }

  const { data: existingQuestions, error: existingError } = await supabase
    .from('questions')
    .select('id')
    .eq('quiz_version_id', input.versionId)

  if (existingError) throwSupabaseError(existingError)

  const existingIds = new Set(
    (existingQuestions ?? []).map((question) => question.id)
  )

  const submittedIds = new Set(
    input.questions
      .map((question) => question.id)
      .filter((id): id is number => id !== undefined)
  )

  for (const id of submittedIds) {
    if (!existingIds.has(id)) {
      throw new Error(
        `Question ${id} does not belong to this draft version.`
      )
    }
  }

  for (const question of input.questions) {
    const questionPayload = {
      question_text: question.questionText.trim(),
      question_type: question.questionType,
      display_order: question.displayOrder,
      points: question.points,
      is_required: question.isRequired,
      quiz_version_id: input.versionId,
    }

    let questionId = question.id

    if (questionId !== undefined) {
      const { error } = await supabase
        .from('questions')
        .update(questionPayload)
        .eq('id', questionId)
        .eq('quiz_version_id', input.versionId)

      if (error) throwSupabaseError(error)
    } else {
      const { data, error } = await supabase
        .from('questions')
        .insert(questionPayload)
        .select('id')
        .single()

      if (error) throwSupabaseError(error)
      if (!data) throw new Error('Failed to create question.')

      questionId = data.id
    }

    const { data: existingOptions, error: optionsError } = await supabase
      .from('question_options')
      .select('id')
      .eq('question_id', questionId)

    if (optionsError) throwSupabaseError(optionsError)

    const existingOptionIds = new Set(
      (existingOptions ?? []).map((option) => option.id)
    )

    const submittedOptionIds = new Set(
      question.options
        .map((option) => option.id)
        .filter((id): id is number => id !== undefined)
    )

    for (const id of submittedOptionIds) {
      if (!existingOptionIds.has(id)) {
        throw new Error(
          `Option ${id} does not belong to question ${questionId}.`
        )
      }
    }

    const removedOptionIds = [...existingOptionIds].filter(
      (id) => !submittedOptionIds.has(id)
    )

    if (removedOptionIds.length > 0) {
      const { error } = await supabase
        .from('question_options')
        .delete()
        .eq('question_id', questionId)
        .in('id', removedOptionIds)

      if (error) throwSupabaseError(error)
    }

    const savedOptions: {
      id: number
      isCorrect: boolean
    }[] = []

    for (const option of question.options) {
      const optionPayload = {
        question_id: questionId,
        option_text: option.optionText.trim(),
        display_order: option.displayOrder,
      }

      if (option.id !== undefined) {
        const { error } = await supabase
          .from('question_options')
          .update(optionPayload)
          .eq('id', option.id)
          .eq('question_id', questionId)

        if (error) throwSupabaseError(error)

        savedOptions.push({
          id: option.id,
          isCorrect: option.isCorrect,
        })
      } else {
        const { data, error } = await supabase
          .from('question_options')
          .insert(optionPayload)
          .select('id')
          .single()

        if (error) throwSupabaseError(error)
        if (!data) throw new Error('Failed to create answer option.')

        savedOptions.push({
          id: data.id,
          isCorrect: option.isCorrect,
        })
      }
    }

    const { error: deleteAnswersError } = await supabase
      .from('question_correct_answers')
      .delete()
      .eq('question_id', questionId)

    if (deleteAnswersError) throwSupabaseError(deleteAnswersError)

    const correctAnswers = savedOptions
      .filter((option) => option.isCorrect)
      .map((option) => ({
        question_id: questionId,
        option_id: option.id,
      }))

    if (correctAnswers.length > 0) {
      const { error } = await supabase
        .from('question_correct_answers')
        .insert(correctAnswers)

      if (error) throwSupabaseError(error)
    }
  }

  const removedQuestionIds = [...existingIds].filter(
    (id) => !submittedIds.has(id)
  )

  if (removedQuestionIds.length > 0) {
    const { error } = await supabase
      .from('questions')
      .delete()
      .eq('quiz_version_id', input.versionId)
      .in('id', removedQuestionIds)

    if (error) throwSupabaseError(error)
  }
}

// ========================================
// UPLOAD QUESTION IMAGE
// ========================================

export async function uploadAdminQuestionImage(
  questionId: number,
  file: File,
  altText?: string
): Promise<AdminQuestionImage> {
  const allowedTypes = [
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
  ]

  if (!allowedTypes.includes(file.type)) {
    throw new Error('Please upload a JPG, PNG, WEBP, or GIF image.')
  }

  const maxSize = 5 * 1024 * 1024

  if (file.size > maxSize) {
    throw new Error('Image size must not exceed 5 MB.')
  }

  const { data: question, error: questionError } = await supabase
    .from('questions')
    .select('id, quiz_version_id')
    .eq('id', questionId)
    .maybeSingle()

  if (questionError) throwSupabaseError(questionError)
  if (!question) throw new Error('Question not found.')

  const { data: questionVersion, error: versionError } = await supabase
    .from('quiz_versions')
    .select('quiz_id')
    .eq('id', question.quiz_version_id)
    .maybeSingle()

  if (versionError) throwSupabaseError(versionError)

  if (!questionVersion) {
    throw new Error('Quiz version not found.')
  }

  await assertAdminEditableVersion(
    questionVersion.quiz_id,
    question.quiz_version_id
  )

  const extension = file.name.split('.').pop()?.toLowerCase() || 'jpg'
  const storagePath =
    `${question.quiz_version_id}/${questionId}/${crypto.randomUUID()}.${extension}`

  const { error: uploadError } = await supabase.storage
    .from('quiz-images')
    .upload(storagePath, file, {
      contentType: file.type,
      upsert: false,
    })

  if (uploadError) throwSupabaseError(uploadError)

  const { data: image, error: imageError } = await supabase
    .from('question_images')
    .insert({
      question_id: questionId,
      storage_path: storagePath,
      alt_text: altText?.trim() || null,
      display_order: 0,
    })
    .select('id, storage_path, alt_text, display_order')
    .single()

  if (imageError || !image) {
    await supabase.storage
      .from('quiz-images')
      .remove([storagePath])

    if (imageError) throwSupabaseError(imageError)

    throw new Error('Could not save question image information.')
  }

  const { data: signedData, error: signedError } = await supabase.storage
    .from('quiz-images')
    .createSignedUrl(storagePath, 3600)

  return {
    id: image.id,
    storagePath: image.storage_path,
    altText: image.alt_text,
    displayOrder: image.display_order,
    signedUrl: signedError ? null : signedData.signedUrl,
  }
}

// ========================================
// DELETE QUESTION IMAGE
// ========================================

export async function deleteAdminQuestionImage(
  imageId: number
): Promise<void> {
  const { data: image, error: imageError } = await supabase
    .from('question_images')
    .select(`
      id,
      question_id,
      storage_path,
      questions (
        quiz_version_id
      )
    `)
    .eq('id', imageId)
    .maybeSingle()

  if (imageError) throwSupabaseError(imageError)
  if (!image) throw new Error('Question image not found.')

  const question = Array.isArray(image.questions)
    ? image.questions[0]
    : image.questions

  if (!question) {
    throw new Error('Associated question not found.')
  }

  const { data: questionVersion, error: versionError } = await supabase
    .from('quiz_versions')
    .select('quiz_id')
    .eq('id', question.quiz_version_id)
    .maybeSingle()

  if (versionError) throwSupabaseError(versionError)

  if (!questionVersion) {
    throw new Error('Quiz version not found.')
  }

  await assertAdminEditableVersion(
    questionVersion.quiz_id,
    question.quiz_version_id
  )

  const { error: deleteError } = await supabase
    .from('question_images')
    .delete()
    .eq('id', imageId)

  if (deleteError) throwSupabaseError(deleteError)

  const { count, error: countError } = await supabase
    .from('question_images')
    .select('id', { count: 'exact', head: true })
    .eq('storage_path', image.storage_path)

  if (countError) {
    throw new Error(
      `Image record deleted, but shared-file usage could not be checked: ${countError.message}`
    )
  }

  if (count === 0) {
    const { error: storageError } = await supabase.storage
      .from('quiz-images')
      .remove([image.storage_path])

    if (storageError) {
      throw new Error(
        `Image record deleted, but its Storage file could not be removed: ${storageError.message}`
      )
    }
  }
}

// ========================================
// SAVE QUIZ DETAILS
// ========================================

export type SaveQuizDetailsInput = {
  quizId: number
  versionId: number
  title: string
  description: string
  passingScore: number
  lessonId: number | null
}

export async function saveAdminQuizDetails(
  input: SaveQuizDetailsInput
): Promise<void> {
  const title = input.title.trim()

  if (!title) {
    throw new Error('Quiz title is required.')
  }

  if (
    !Number.isInteger(input.passingScore) ||
    input.passingScore < 0 ||
    input.passingScore > 100
  ) {
    throw new Error('Passing score must be between 0 and 100.')
  }

  if (
    input.lessonId !== null &&
    (!Number.isInteger(input.lessonId) || input.lessonId <= 0)
  ) {
    throw new Error('Invalid lesson ID.')
  }

  await assertAdminEditableVersion(input.quizId, input.versionId)

  const { error: updateVersionError } = await supabase
    .from('quiz_versions')
    .update({
      title,
      description: input.description.trim() || null,
      passing_score: input.passingScore,
    })
    .eq('id', input.versionId)
    .eq('quiz_id', input.quizId)

  if (updateVersionError) throwSupabaseError(updateVersionError)

  const { error: updateQuizError } = await supabase
    .from('quizzes')
    .update({
      lesson_id: input.lessonId,
    })
    .eq('id', input.quizId)

  if (updateQuizError) throwSupabaseError(updateQuizError)
}

// ========================================
// PUBLISH QUIZ VERSION
// ========================================

export async function publishAdminQuizVersion(
  quizId: number,
  versionId: number
): Promise<void> {
  const { error } = await supabase.rpc('publish_quiz_version', {
    p_quiz_id: quizId,
    p_version_id: versionId,
  })

  if (error) {
    throw new Error(`Could not publish quiz: ${error.message}`)
  }
}

// ========================================
// CREATE DRAFT VERSION
// ========================================

export async function createAdminQuizDraftVersion(
  quizId: number,
  sourceVersionId: number
): Promise<number> {
  const { data, error } = await supabase.rpc(
    'create_quiz_draft_version',
    {
      p_quiz_id: quizId,
      p_source_version_id: sourceVersionId,
    }
  )

  if (error) {
    throw new Error(`Could not create quiz draft: ${error.message}`)
  }

  if (data === null) {
    throw new Error('Draft creation returned no version ID.')
  }

  return Number(data)
}

// ========================================
// ARCHIVE QUIZ
// ========================================

export async function archiveAdminQuiz(
  quizId: number
): Promise<void> {
  const { data: quiz, error: fetchError } = await supabase
    .from('quizzes')
    .select('id, archived_at')
    .eq('id', quizId)
    .maybeSingle()

  if (fetchError) throwSupabaseError(fetchError)
  if (!quiz) throw new Error('Quiz not found.')

  if (quiz.archived_at) {
    throw new Error('This quiz is already archived.')
  }

  // Archiving does not change accepting_attempts.
  const { error } = await supabase
    .from('quizzes')
    .update({
      archived_at: new Date().toISOString(),
    })
    .eq('id', quizId)

  if (error) {
    throw new Error(`Could not archive quiz: ${error.message}`)
  }
}

// ========================================
// DELETE DRAFT VERSION
// ========================================

export async function deleteAdminQuizDraftVersion(
  quizId: number,
  versionId: number
): Promise<void> {
  // Confirm that the version exists and belongs to this quiz.
  const { data: version, error: versionError } = await supabase
    .from('quiz_versions')
    .select('id, quiz_id, status, review_status')
    .eq('id', versionId)
    .eq('quiz_id', quizId)
    .maybeSingle()

  if (versionError) throwSupabaseError(versionError)

  if (!version) {
    throw new Error('Quiz version not found.')
  }

  // Only approved admin-editable drafts can be deleted here.
  // Pending/rejected student submissions are not ordinary admin drafts.
  await assertAdminEditableVersion(quizId, versionId)

  // Collect image paths before deleting the draft.
  const { data: questionRows, error: questionError } = await supabase
    .from('questions')
    .select('id')
    .eq('quiz_version_id', versionId)

  if (questionError) throwSupabaseError(questionError)

  const questionIds = (questionRows ?? []).map(
    (question) => question.id
  )

  let storagePaths: string[] = []

  if (questionIds.length > 0) {
    const { data: imageRows, error: imageError } = await supabase
      .from('question_images')
      .select('storage_path')
      .in('question_id', questionIds)

    if (imageError) throwSupabaseError(imageError)

    storagePaths = [
      ...new Set(
        (imageRows ?? []).map((image) => image.storage_path)
      ),
    ]
  }

  // Delete only the draft version.
  // Its child rows must be configured to cascade on deletion.
  const { error: deleteError } = await supabase
    .from('quiz_versions')
    .delete()
    .eq('id', versionId)
    .eq('quiz_id', quizId)
    .eq('status', 'draft')
    .eq('review_status', 'approved')

  if (deleteError) {
    throw new Error(
      `Could not delete draft version: ${deleteError.message}`
    )
  }

  // Verify that the version was actually deleted.
  const { data: remainingVersion, error: verifyError } = await supabase
    .from('quiz_versions')
    .select('id')
    .eq('id', versionId)
    .maybeSingle()

  if (verifyError) {
    throw new Error(
      `Draft deletion could not be verified: ${verifyError.message}`
    )
  }

  if (remainingVersion) {
    throw new Error(
      'The draft version still exists. Check the database delete policy.'
    )
  }

  // Remove only files no longer referenced by any question version.
  for (const storagePath of storagePaths) {
    const { count, error: countError } = await supabase
      .from('question_images')
      .select('id', { count: 'exact', head: true })
      .eq('storage_path', storagePath)

    if (countError) {
      throw new Error(
        `Draft deleted, but image usage could not be checked for ${storagePath}: ` +
        countError.message
      )
    }

    if (count === 0) {
      const { error: storageError } = await supabase.storage
        .from('quiz-images')
        .remove([storagePath])

      if (storageError) {
        throw new Error(
          `Draft deleted, but an unused image could not be removed: ${storageError.message}`
        )
      }
    }
  }
}