
import { supabase } from '../lib/supabase'

export type QuizStatus = 'draft' | 'published' | 'superseded'

export type QuestionType =
  | 'multiple_choice'
  | 'true_false'
  | 'short_answer'

export type AttemptStatus =
  | 'in_progress'
  | 'submitted'
  | 'graded'

export type ReviewStatus =
  | 'not_required'
  | 'pending'
  | 'reviewed'

export type Quiz = {
  id: number
  lessonId: number | null
  topicId: number | null
  topicTitle: string | null
  createdAt: string
  archivedAt: string | null
  acceptingAttempts: boolean
  currentPublishedVersionId: number | null
  currentVersion: QuizVersion | null
}

export type QuizTopic = {
  id: number
  title: string
}

export type QuizVersion = {
  id: number
  quizId: number
  versionNumber: number
  title: string
  description: string | null
  passingScore: number
  status: QuizStatus
  createdAt: string
  publishedAt: string | null
  questions: QuizQuestion[]
}

export type QuizQuestion = {
  id: number
  quizVersionId: number
  questionText: string
  questionType: QuestionType
  displayOrder: number
  points: number
  isRequired: boolean
  options: QuestionOption[]
  images: QuestionImage[]
}

export type QuestionOption = {
  id: number
  questionId: number
  optionText: string
  displayOrder: number
}

export type QuestionImage = {
  id: number
  questionId: number
  storagePath: string
  imageUrl: string
  altText: string | null
  displayOrder: number
}

export type QuizAttempt = {
  id: number
  userId: string
  quizId: number
  quizVersionId: number
  quizTitleSnapshot: string
  passingScoreSnapshot: number
  status: AttemptStatus
  score: number | null
  passed: boolean | null
  startedAt: string
  submittedAt: string | null
  gradedAt: string | null
}

export type QuizAnswer = {
  id: number
  attemptId: number
  questionId: number
  quizVersionId: number
  selectedOptionId: number | null
  answerText: string | null
  questionTextSnapshot: string
  questionTypeSnapshot: QuestionType
  selectedOptionTextSnapshot: string | null
  maxPointsSnapshot: number
  pointsAwarded: number | null
  reviewStatus: ReviewStatus
  feedback: string | null
}

export type QuizQuestionFeedback = {
  questionId: number
  explanation: string
}

/* ------------------------------------------------------------------
   Database mapping helpers
   ------------------------------------------------------------------ */

function throwIfError(error: { message: string } | null) {
  if (error) {
    throw new Error(error.message)
  }
}

export async function getTopics(): Promise<QuizTopic[]> {
  const { data, error } = await supabase
    .from('topics')
    .select('id, title')
    .order('display_order')

  throwIfError(error)

  return (data ?? []).map(topic => ({
    id: topic.id,
    title: topic.title,
  }))
}

function mapAttempt(row: any): QuizAttempt {
  return {
    id: row.id,
    userId: row.user_id ?? '',
    quizId: row.quiz_id,
    quizVersionId: row.quiz_version_id,
    quizTitleSnapshot: row.quiz_title_snapshot,
    passingScoreSnapshot: row.passing_score_snapshot,
    status:
      row.status === 'pending_review'
        ? 'submitted'
        : row.status,
    score: row.score === null ? null : Number(row.score),
    passed: row.passed,
    startedAt: row.started_at,
    submittedAt: row.submitted_at,
    gradedAt: row.graded_at,
  }
}

function mapAnswer(row: any): QuizAnswer {
  return {
    id: row.id,
    attemptId: row.attempt_id,
    questionId: row.question_id,
    quizVersionId: row.quiz_version_id,
    selectedOptionId: row.selected_option_id,
    answerText: row.answer_text,
    questionTextSnapshot: row.question_text_snapshot,
    questionTypeSnapshot: row.question_type_snapshot,
    selectedOptionTextSnapshot: row.selected_option_text_snapshot,
    maxPointsSnapshot: row.max_points_snapshot,
    pointsAwarded:
      row.points_awarded === null
        ? null
        : Number(row.points_awarded),
    reviewStatus: row.review_status,
    feedback: row.feedback,
  }
}

//whatever

async function getQuizTopicMap(
  quizzes: any[]
): Promise<Map<number, QuizTopic | null>> {
  const lessonIds = [
    ...new Set(
      quizzes
        .map(quiz => quiz.lesson_id)
        .filter((id): id is number => id !== null)
    ),
  ]

  const result = new Map<number, QuizTopic | null>()

  quizzes.forEach(quiz => {
    result.set(quiz.id, null)
  })

  if (lessonIds.length === 0) return result

  const { data: lessons, error: lessonError } = await supabase
    .from('lessons')
    .select('id, topic_id')
    .in('id', lessonIds)

  throwIfError(lessonError)

  const topicIds = [
    ...new Set(
      (lessons ?? [])
        .map(lesson => lesson.topic_id)
        .filter((id): id is number => id !== null)
    ),
  ]

  if (topicIds.length === 0) return result

  const { data: topics, error: topicError } = await supabase
    .from('topics')
    .select('id, title')
    .in('id', topicIds)

  throwIfError(topicError)

  const topicMap = new Map(
    (topics ?? []).map(topic => [
      topic.id,
      { id: topic.id, title: topic.title },
    ])
  )

  const lessonTopicMap = new Map(
    (lessons ?? []).map(lesson => [
      lesson.id,
      topicMap.get(lesson.topic_id) ?? null,
    ])
  )

  quizzes.forEach(quiz => {
    if (quiz.lesson_id !== null) {
      result.set(
        quiz.id,
        lessonTopicMap.get(quiz.lesson_id) ?? null
      )
    }
  })

  return result
}

/**
 * Load a quiz version and all its student-visible questions,
 * options, and images.
 *
 * Correct answers are never selected here.
 */
async function loadQuizVersion(row: any): Promise<QuizVersion> {
  const { data: questionRows, error: questionError } = await supabase
    .from('questions')
    .select('*')
    .eq('quiz_version_id', row.id)
    .order('display_order')

  throwIfError(questionError)

  const questions = questionRows ?? []
  const questionIds = questions.map(question => question.id)

  let optionRows: any[] = []
  let imageRows: any[] = []

  if (questionIds.length > 0) {
    const [optionsResult, imagesResult] = await Promise.all([
      supabase
        .from('question_options')
        .select('*')
        .in('question_id', questionIds)
        .order('display_order'),

      supabase
        .from('question_images')
        .select('*')
        .in('question_id', questionIds)
        .order('display_order'),
    ])

    throwIfError(optionsResult.error)
    throwIfError(imagesResult.error)

    optionRows = optionsResult.data ?? []
    imageRows = imagesResult.data ?? []
  }

  // Generate signed URLs for private question images.
  const imagesWithUrls = await Promise.all(
    imageRows.map(async image => {
      const { data, error } = await supabase.storage
        .from('quiz-images')
        .createSignedUrl(image.storage_path, 3600)

      throwIfError(error)

      if (!data?.signedUrl) {
        throw new Error('Unable to load a quiz question image.')
      }

      return {
        id: image.id,
        questionId: image.question_id,
        storagePath: image.storage_path,
        imageUrl: data.signedUrl,
        altText: image.alt_text,
        displayOrder: image.display_order,
      }
    })
  )

  return {
    id: row.id,
    quizId: row.quiz_id,
    versionNumber: row.version_number,
    title: row.title,
    description: row.description,
    passingScore: row.passing_score,
    status: row.status,
    createdAt: row.created_at,
    publishedAt: row.published_at,

    questions: questions.map(question => ({
      id: question.id,
      quizVersionId: question.quiz_version_id,
      questionText: question.question_text,
      questionType: question.question_type,
      displayOrder: question.display_order,
      points: question.points,
      isRequired: question.is_required,

      options: optionRows
        .filter(option => option.question_id === question.id)
        .map(option => ({
          id: option.id,
          questionId: option.question_id,
          optionText: option.option_text,
          displayOrder: option.display_order,
        })),

      images: imagesWithUrls.filter(
        image => image.questionId === question.id
      ),
    })),
  }
}

/* ------------------------------------------------------------------
   Student quiz library
   ------------------------------------------------------------------ */

/** Get quizzes currently available to students. */
export async function getQuizzes(): Promise<Quiz[]> {
  const { data: quizRows, error } = await supabase
    .from('quizzes')
    .select('*')
    .is('archived_at', null)
    .eq('accepting_attempts', true)
    .not('current_published_version_id', 'is', null)
    .order('created_at', { ascending: false })

  throwIfError(error)

  const quizzes = quizRows ?? []

  const topicMap = await getQuizTopicMap(quizzes)

  const versionIds = quizzes
    .map(quiz => quiz.current_published_version_id)
    .filter((id): id is number => id !== null)

  if (versionIds.length === 0) return []

  const { data: versionRows, error: versionError } = await supabase
    .from('quiz_versions')
    .select('*')
    .in('id', versionIds)
    .eq('status', 'published')

  throwIfError(versionError)

  const versions = await Promise.all(
    (versionRows ?? []).map(loadQuizVersion)
  )

  const versionMap = new Map(
    versions.map(version => [version.id, version])
  )

  return quizzes
    .map(quiz => ({
      id: quiz.id,
      lessonId: quiz.lesson_id,
      topicId: topicMap.get(quiz.id)?.id ?? null,
      topicTitle: topicMap.get(quiz.id)?.title ?? null,
      createdAt: quiz.created_at,
      archivedAt: quiz.archived_at,
      acceptingAttempts: quiz.accepting_attempts,
      currentPublishedVersionId: quiz.current_published_version_id,
      currentVersion:
        versionMap.get(quiz.current_published_version_id) ?? null,
    }))
    .filter(quiz => quiz.currentVersion !== null)
}

/** Get one quiz by its permanent identity ID. */
export async function getQuizById(
  quizId: number
): Promise<Quiz | null> {
  const { data: row, error } = await supabase
    .from('quizzes')
    .select('*')
    .eq('id', quizId)
    .maybeSingle()

  throwIfError(error)

  if (!row) return null

  const topicMap = await getQuizTopicMap([row])
  const quizTopic = topicMap.get(row.id) ?? null

  let currentVersion: QuizVersion | null = null

  if (row.current_published_version_id !== null) {
    const { data: versionRow, error: versionError } = await supabase
      .from('quiz_versions')
      .select('*')
      .eq('id', row.current_published_version_id)
      .eq('quiz_id', quizId)
      .eq('status', 'published')
      .maybeSingle()

    throwIfError(versionError)

    if (versionRow) {
      currentVersion = await loadQuizVersion(versionRow)
    }
  }

  return {
    id: row.id,
    lessonId: row.lesson_id,
    topicId: quizTopic?.id ?? null,
    topicTitle: quizTopic?.title ?? null,
    createdAt: row.created_at,
    archivedAt: row.archived_at,
    acceptingAttempts: row.accepting_attempts,
    currentPublishedVersionId: row.current_published_version_id,
    currentVersion,
  }
}

/* ------------------------------------------------------------------
   Attempts and saved answers
   ------------------------------------------------------------------ */

/** Get the exact version pinned to an existing attempt. */
export async function getQuizVersionForAttempt(
  attemptId: number
): Promise<QuizVersion | null> {
  const { data: attempt, error: attemptError } = await supabase
    .from('quiz_attempts')
    .select('quiz_id, quiz_version_id')
    .eq('id', attemptId)
    .maybeSingle()

  throwIfError(attemptError)

  if (!attempt) return null

  const { data: versionRow, error: versionError } = await supabase
    .from('quiz_versions')
    .select('*')
    .eq('id', attempt.quiz_version_id)
    .eq('quiz_id', attempt.quiz_id)
    .maybeSingle()

  throwIfError(versionError)

  if (!versionRow) return null

  return loadQuizVersion(versionRow)
}

/** Get the authenticated student's attempt history. */
export async function getMyQuizAttempts(): Promise<QuizAttempt[]> {
  const { data: authData, error: authError } =
    await supabase.auth.getUser()

  throwIfError(authError)

  const user = authData.user

  if (!user) {
    throw new Error('You must be logged in to view quiz attempts.')
  }

  const { data, error } = await supabase
    .from('quiz_attempts')
    .select('*')
    .eq('user_id', user.id)
    .order('started_at', { ascending: false })

  throwIfError(error)

  return (data ?? []).map(mapAttempt)
}

/** Get saved answers belonging to one attempt. */
export async function getQuizAnswers(
  attemptId: number
): Promise<QuizAnswer[]> {
  const { data, error } = await supabase
    .from('quiz_answers')
    .select('*')
    .eq('attempt_id', attemptId)
    .order('created_at')

  throwIfError(error)

  return (data ?? []).map(mapAnswer)
}

/** Get one attempt by ID. */
export async function getQuizAttempt(
  attemptId: number
): Promise<QuizAttempt | null> {
  const { data, error } = await supabase
    .from('quiz_attempts')
    .select('*')
    .eq('id', attemptId)
    .maybeSingle()

  throwIfError(error)

  return data ? mapAttempt(data) : null
}

/**
 * Start a new attempt or resume an existing unfinished attempt.
 * The database RPC pins the attempt to the published version.
 *
 * The optional userId parameter is retained for compatibility with
 * the old service, but authentication is now handled by Supabase.
 */
export async function startQuizAttempt(
  quizId: number,
  _userId?: string
): Promise<QuizAttempt> {
  const { data: attemptId, error } = await supabase.rpc(
    'start_quiz_attempt',
    { p_quiz_id: quizId }
  )

  throwIfError(error)

  if (attemptId === null || attemptId === undefined) {
    throw new Error('Could not start the quiz attempt.')
  }

  const attempt = await getQuizAttempt(Number(attemptId))

  if (!attempt) {
    throw new Error('The new quiz attempt could not be loaded.')
  }

  return attempt
}

/** Save or update one answer in an unfinished attempt. */
export async function saveQuizAnswer(
  attemptId: number,
  questionId: number,
  selectedOptionId: number | null,
  answerText: string | null
): Promise<QuizAnswer> {
  const cleanedAnswer = answerText?.trim() || null

  const { data: answerId, error } = await supabase.rpc(
    'save_quiz_answer',
    {
      p_attempt_id: attemptId,
      p_question_id: questionId,
      p_selected_option_id: selectedOptionId,
      p_answer_text: cleanedAnswer,
    }
  )

  throwIfError(error)

  if (answerId === null || answerId === undefined) {
    throw new Error('Could not save your answer.')
  }

  const { data, error: answerError } = await supabase
    .from('quiz_answers')
    .select('*')
    .eq('id', Number(answerId))
    .single()

  throwIfError(answerError)

  return mapAnswer(data)
}

/** Submit an attempt and automatically grade objective questions. */
export async function submitQuizAttempt(
  attemptId: number
): Promise<QuizAttempt> {
  const { error } = await supabase.rpc(
    'submit_quiz_attempt',
    { p_attempt_id: attemptId }
  )

  throwIfError(error)

  const attempt = await getQuizAttempt(attemptId)

  if (!attempt) {
    throw new Error('The submitted attempt could not be loaded.')
  }

  return attempt
}

/**
 * Get reviewer feedback for answers in a submitted attempt.
 *
 * The current database stores manual-review feedback in
 * quiz_answers.feedback. General educational explanations are
 * not yet stored in the database.
 */
export async function getQuizQuestionFeedback(
  attemptId: number
): Promise<QuizQuestionFeedback[]> {
  const { data, error } = await supabase
    .from('quiz_answers')
    .select('question_id, feedback')
    .eq('attempt_id', attemptId)
    .not('feedback', 'is', null)

  throwIfError(error)

  return (data ?? []).map(answer => ({
    questionId: answer.question_id,
    explanation: answer.feedback ?? '',
  }))
}
