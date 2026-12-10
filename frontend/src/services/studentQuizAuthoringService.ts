
import { supabase } from '../lib/supabase'
import type { SaveQuestionInput } from './adminQuizService'

// ========================================
// TYPES
// ========================================

export type SaveStudentQuizDraftInput = {
  quizId: number
  versionId: number
  title: string
  description: string | null
  passingScore: number
  lessonId: number | null
  questions: SaveQuestionInput[]
}


export type MyQuiz = {
  quiz_id: number
  lesson_id: number | null
  quiz_created_at: string
  archived_at: string | null
  moderation_status: 'active' | 'suspended'
  suspension_reason: string | null

  version_id: number | null
  version_number: number | null
  title: string | null
  description: string | null
  passing_score: number | null
  version_status: 'draft' | 'published' | 'superseded' | null
  review_status: 'not_submitted' | 'pending' | 'approved' | 'rejected' | null
  review_feedback: string | null
  version_created_at: string | null
  published_at: string | null
  reviewed_at: string | null
  is_current_published: boolean
}

// ========================================
// GET MY QUIZZES
// ========================================

export async function getMyQuizzes(): Promise<MyQuiz[]> {
  const { data, error } = await supabase.rpc('get_my_quizzes')

  if (error) {
    throw new Error(`Could not load your quizzes: ${error.message}`)
  }

  return (data ?? []) as MyQuiz[]
}

// ========================================
// CREATE STUDENT QUIZ
// ========================================

export async function createStudentQuiz(): Promise<{
  quiz_id: number
  version_id: number
}> {
  const { data, error } = await supabase.rpc('create_student_quiz')

  if (error) {
    throw new Error(`Could not create quiz: ${error.message}`)
  }

  return data[0]
}

// ========================================
// DUPLICATE STUDENT QUIZ
// ========================================

export async function duplicateStudentQuiz(
  sourceQuizId: number,
): Promise<{
  quiz_id: number
  version_id: number
}> {
  const { data, error } = await supabase.rpc('duplicate_student_quiz', {
    p_source_quiz_id: sourceQuizId,
  })

  if (error) {
    throw new Error(`Could not duplicate quiz: ${error.message}`)
  }

  return data[0]
}


// ========================================
// SAVE STUDENT QUIZ DRAFT
// ========================================

export async function saveStudentQuizDraft(
  input: SaveStudentQuizDraftInput,
): Promise<void> {
  const { error } = await supabase.rpc('save_student_quiz_draft', {
    p_quiz_id: input.quizId,
    p_version_id: input.versionId,
    p_payload: {
      title: input.title,
      description: input.description,
      passingScore: input.passingScore,
      lessonId: input.lessonId,
      questions: input.questions,
    },
  })

  if (error) {
    throw new Error(`Could not save quiz draft: ${error.message}`)
  }
}


export async function submitStudentQuizForReview(
  quizId: number,
  versionId: number,
): Promise<void> {
  const { error } = await supabase.rpc(
    'submit_student_quiz_for_review',
    {
      p_quiz_id: quizId,
      p_version_id: versionId,
    },
  )

  if (error) {
    throw new Error(
      `Could not submit quiz for review: ${error.message}`,
    )
  }
}


// ========================================
// GET STUDENT QUIZ EDITOR
// ========================================

export async function getMyQuizEditor(quizId: number) {
  const { data, error } = await supabase.rpc('get_my_quiz_editor', {
    p_quiz_id: quizId,
  })

  if (error) {
    throw new Error(`Could not load quiz editor: ${error.message}`)
  }

  return data
}