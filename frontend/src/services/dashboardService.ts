import {
  getLearnPageData,
  type LearnTopic,
} from './learnService'

// ============================================
// Types
// ============================================

export type ContinueLearningData = {
  topicId: number
  topicTitle: string
  lessonId: number
  lessonTitle: string
  description: string
  estimatedMinutes: number
  status: 'in_progress' | 'available'
}

export type GreenActionsTodayData = {
  completedCount: number
}

export type DashboardPageData = {
  completedLessons: number
  totalLessons: number
  topics: LearnTopic[]
  continueLearning: ContinueLearningData | null
  greenActionsToday: GreenActionsTodayData | null
}

// ============================================
// Dashboard Data
// ============================================

export async function getDashboardPageData(): Promise<DashboardPageData> {
  // Reuse the existing learning overview API.
  // This keeps dashboard progress consistent with the Learn page.
  const learnData = await getLearnPageData()

  // TODO:
  // Connect this to a cross-topic student learning API.
  // The existing getStudentLearningMap(topicId) only returns
  // the map for one topic at a time.
  const continueLearning = await getContinueLearning()

  // TODO:
  // Connect this to a student green-action summary API.
  const greenActionsToday = await getGreenActionsToday()

  return {
    completedLessons: learnData.user.completedLessons,
    totalLessons: learnData.user.totalLessons,
    topics: learnData.topics,
    continueLearning,
    greenActionsToday,
  }
}

// ============================================
// Placeholder APIs
// ============================================

/**
 * TODO: Implement a cross-topic query that returns:
 * 1. The student's most relevant in-progress lesson, if any.
 * 2. Otherwise, the next available lesson.
 *
 * The implementation must respect the existing learning-tree rules:
 * prerequisites, optional branches, and branch progression.
 *
 * Do not return mock lesson data.
 */
export async function getContinueLearning(): Promise<ContinueLearningData | null> {
  return null
}

/**
 * TODO: Query green_action_logs for the authenticated student
 * and count completed actions for the current local day.
 *
 * Confirm the intended timezone and completion status before
 * implementing the date filter.
 */
export async function getGreenActionsToday(): Promise<GreenActionsTodayData | null> {
  return null
}

/**
 * TODO: Implement after the shared points transaction ledger
 * is created and connected to point-awarding events.
 */
export async function getPointsEarnedToday(): Promise<number | null> {
  return null
}