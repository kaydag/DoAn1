
import { supabase } from '../lib/supabase'

// ============================================
// Types
// ============================================

export type LearnUser = {
  completedLessons: number
  totalLessons: number
}

export type LearnTopic = {
  id: number
  title: string
  description: string
  completedLessons: number
  totalLessons: number
}

export type LearnPageData = {
  user: LearnUser
  topics: LearnTopic[]
}

// ============================================
// Student Learning Overview
// ============================================

export async function getLearnPageData(): Promise<LearnPageData> {
  // 1. Identify the authenticated student.
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser()

  if (userError) throw userError
  if (!user) throw new Error('You must be logged in to view your learning page.')

  // 2. Get active topics.
  const { data: topicRows, error: topicError } = await supabase
    .from('topics')
    .select('id, title, description')
    .is('archived_at', null)
    .order('display_order')
    .order('id')

  if (topicError) throw topicError

  if (!topicRows || topicRows.length === 0) {
    return {
      user: {
        completedLessons: 0,
        totalLessons: 0,
      },
      topics: [],
    }
  }

  const topicIds = topicRows.map(topic => Number(topic.id))

  // 3. Get active branches belonging to these topics.
  const { data: branchRows, error: branchError } = await supabase
    .from('learning_branches')
    .select('id, topic_id')
    .in('topic_id', topicIds)
    .is('archived_at', null)

  if (branchError) throw branchError

  const branchToTopic = new Map<number, number>(
    (branchRows ?? []).map(branch => [
      Number(branch.id),
      Number(branch.topic_id),
    ])
  )

  const branchIds = [...branchToTopic.keys()]

  if (branchIds.length === 0) {
    return {
      user: {
        completedLessons: 0,
        totalLessons: 0,
      },
      topics: topicRows.map(topic => ({
        id: Number(topic.id),
        title: topic.title,
        description: topic.description ?? '',
        completedLessons: 0,
        totalLessons: 0,
      })),
    }
  }

  // 4. Get active lesson placements.
  const { data: nodeRows, error: nodeError } = await supabase
    .from('learning_nodes')
    .select('branch_id, lesson_id')
    .in('branch_id', branchIds)
    .is('removed_at', null)

  if (nodeError) throw nodeError

  const lessonIds = [
    ...new Set((nodeRows ?? []).map(node => Number(node.lesson_id))),
  ]

  if (lessonIds.length === 0) {
    return {
      user: {
        completedLessons: 0,
        totalLessons: 0,
      },
      topics: topicRows.map(topic => ({
        id: Number(topic.id),
        title: topic.title,
        description: topic.description ?? '',
        completedLessons: 0,
        totalLessons: 0,
      })),
    }
  }

  // 5. Keep only published lessons.
  const { data: lessonRows, error: lessonError } = await supabase
    .from('lessons')
    .select('id')
    .in('id', lessonIds)
    .eq('is_published', true)

  if (lessonError) throw lessonError

  const publishedLessonIds = new Set(
    (lessonRows ?? []).map(lesson => Number(lesson.id))
  )

  // 6. Count published lessons for each topic.
  const topicLessonIds = new Map<number, Set<number>>()

  for (const node of nodeRows ?? []) {
    const topicId = branchToTopic.get(Number(node.branch_id))
    const lessonId = Number(node.lesson_id)

    if (topicId === undefined || !publishedLessonIds.has(lessonId)) {
      continue
    }

    if (!topicLessonIds.has(topicId)) {
      topicLessonIds.set(topicId, new Set())
    }

    topicLessonIds.get(topicId)!.add(lessonId)
  }

  const allPublishedLessonIds = [
    ...new Set(
      [...topicLessonIds.values()].flatMap(ids => [...ids])
    ),
  ]

  // 7. Get progress belonging only to the authenticated student.
  const { data: progressRows, error: progressError } = await supabase
    .from('lesson_progress')
    .select('lesson_id, status')
    .eq('user_id', user.id)
    .in('lesson_id', allPublishedLessonIds)

  if (progressError) throw progressError

  const completedLessonIds = new Set(
    (progressRows ?? [])
      .filter(progress => progress.status === 'completed')
      .map(progress => Number(progress.lesson_id))
  )

  // 8. Build topic overview.
  const topics: LearnTopic[] = topicRows.map(topic => {
    const topicId = Number(topic.id)
    const topicLessons = topicLessonIds.get(topicId) ?? new Set<number>()

    const completedLessons = [...topicLessons].filter(
      lessonId => completedLessonIds.has(lessonId)
    ).length

    return {
      id: topicId,
      title: topic.title,
      description: topic.description ?? '',
      completedLessons,
      totalLessons: topicLessons.size,
    }
  })

  // 9. Calculate overall student progress.
  const totalLessons = allPublishedLessonIds.length

  const completedLessons = allPublishedLessonIds.filter(
    lessonId => completedLessonIds.has(lessonId)
  ).length

  return {
    user: {
      completedLessons,
      totalLessons,
    },
    topics,
  }
}
