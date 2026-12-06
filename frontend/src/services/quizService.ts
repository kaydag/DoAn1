
/**
 * Quiz service
 *
 * The data structure follows the Supabase schema:
 * quizzes -> quiz_versions -> questions -> question_options
 *
 * Correct answers are intentionally excluded from student-facing data.
 */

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

/** Permanent quiz identity. */
export type Quiz = {
  id: number
  lessonId: number | null
  createdAt: string
  archivedAt: string | null
  acceptingAttempts: boolean
  currentPublishedVersionId: number | null
  currentVersion: QuizVersion | null
}

/** A specific edition of a quiz. */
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

/** A question belonging to one exact quiz version. */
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
  altText: string | null
  displayOrder: number
}

/** One student's attempt, pinned to a specific version. */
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

/** A student's saved answer. */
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

/* ------------------------------------------------------------------
   Mock data
   ------------------------------------------------------------------ */

const mockQuizVersions: QuizVersion[] = [
  {
    id: 102,
    quizId: 12,
    versionNumber: 2,
    title: 'Understanding waste separation',
    description:
      'Check your understanding of recyclable materials and proper waste separation.',
    passingScore: 70,
    status: 'published',
    createdAt: '2026-11-28T08:00:00.000Z',
    publishedAt: '2026-12-01T08:00:00.000Z',
    questions: [
      {
        id: 201,
        quizVersionId: 102,
        questionText:
          'Which of these materials is commonly recyclable?',
        questionType: 'multiple_choice',
        displayOrder: 1,
        points: 1,
        isRequired: true,
        options: [
          {
            id: 301,
            questionId: 201,
            optionText: 'Clean cardboard',
            displayOrder: 1,
          },
          {
            id: 302,
            questionId: 201,
            optionText: 'Used tissue paper',
            displayOrder: 2,
          },
          {
            id: 303,
            questionId: 201,
            optionText: 'Food scraps mixed with plastic',
            displayOrder: 3,
          },
          {
            id: 304,
            questionId: 201,
            optionText: 'Contaminated packaging',
            displayOrder: 4,
          },
        ],
        images: [],
      },
      {
        id: 202,
        quizVersionId: 102,
        questionText:
          'What should you generally do before placing a recyclable container in a recycling bin?',
        questionType: 'multiple_choice',
        displayOrder: 2,
        points: 1,
        isRequired: true,
        options: [
          {
            id: 305,
            questionId: 202,
            optionText: 'Empty and clean it',
            displayOrder: 1,
          },
          {
            id: 306,
            questionId: 202,
            optionText: 'Fill it with other waste',
            displayOrder: 2,
          },
          {
            id: 307,
            questionId: 202,
            optionText: 'Leave leftover food inside',
            displayOrder: 3,
          },
        ],
        images: [],
      },
      {
        id: 203,
        quizVersionId: 102,
        questionText:
          'Recycling rules can differ depending on local facilities.',
        questionType: 'true_false',
        displayOrder: 3,
        points: 1,
        isRequired: true,
        options: [
          {
            id: 308,
            questionId: 203,
            optionText: 'True',
            displayOrder: 1,
          },
          {
            id: 309,
            questionId: 203,
            optionText: 'False',
            displayOrder: 2,
          },
        ],
        images: [],
      },
      {
        id: 204,
        quizVersionId: 102,
        questionText:
          'In your own words, explain why separating waste correctly matters.',
        questionType: 'short_answer',
        displayOrder: 4,
        points: 2,
        isRequired: true,
        options: [],
        images: [],
      },
    ],
  },
]

const mockQuizzes: Quiz[] = [
  {
    id: 12,
    lessonId: 5,
    createdAt: '2026-11-20T08:00:00.000Z',
    archivedAt: null,
    acceptingAttempts: true,
    currentPublishedVersionId: 102,
    currentVersion: mockQuizVersions[0],
  },
]

const mockAttempts: QuizAttempt[] = [
  {
    id: 501,
    userId: '00000000-0000-4000-8000-000000000001',
    quizId: 12,
    quizVersionId: 102,
    quizTitleSnapshot: 'Understanding waste separation',
    passingScoreSnapshot: 70,
    status: 'in_progress',
    score: null,
    passed: null,
    startedAt: '2026-12-05T09:00:00.000Z',
    submittedAt: null,
    gradedAt: null,
  },
]

const mockAnswers: QuizAnswer[] = []

/* ------------------------------------------------------------------
   Service functions
   ------------------------------------------------------------------ */

/** Get quizzes currently available to students. */
export async function getQuizzes(): Promise<Quiz[]> {
  await new Promise(resolve => setTimeout(resolve, 200))

  return mockQuizzes
    .filter(
      quiz =>
        quiz.archivedAt === null &&
        quiz.acceptingAttempts &&
        quiz.currentVersion?.status === 'published'
    )
    .map(quiz => ({ ...quiz }))
}

/** Get one quiz by its permanent identity ID. */
export async function getQuizById(
  quizId: number
): Promise<Quiz | null> {
  await new Promise(resolve => setTimeout(resolve, 150))

  const quiz = mockQuizzes.find(item => item.id === quizId)

  return quiz ? { ...quiz } : null
}

/** Get the exact version pinned to an existing attempt. */
export async function getQuizVersionForAttempt(
  attemptId: number
): Promise<QuizVersion | null> {
  await new Promise(resolve => setTimeout(resolve, 150))

  const attempt = mockAttempts.find(item => item.id === attemptId)
  if (!attempt) return null

  const version = mockQuizVersions.find(
    item =>
      item.id === attempt.quizVersionId &&
      item.quizId === attempt.quizId
  )

  return version ? { ...version } : null
}

/** Get the student's mock attempt history. */
export async function getMyQuizAttempts(): Promise<QuizAttempt[]> {
  await new Promise(resolve => setTimeout(resolve, 150))

  return mockAttempts.map(attempt => ({ ...attempt }))
}

/** Get saved answers belonging to one attempt. */
export async function getQuizAnswers(
  attemptId: number
): Promise<QuizAnswer[]> {
  await new Promise(resolve => setTimeout(resolve, 150))

  return mockAnswers
    .filter(answer => answer.attemptId === attemptId)
    .map(answer => ({ ...answer }))
}
