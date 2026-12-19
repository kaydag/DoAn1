
import { supabase } from '../lib/supabase'

import type {
  LearningTopic,
  LearningBranch,
  LearningNode,
  LearningConnection,
} from './learningMapService'

// ============================================
// Types
// ============================================

export type StudentLessonStatus =
  | 'completed'
  | 'in_progress'
  | 'available'
  | 'locked'

export type StudentLearningMap = {
  topic: LearningTopic
  branches: LearningBranch[]
  nodes: LearningNode[]
  connections: LearningConnection[]
  lessonStatuses: Record<number, StudentLessonStatus>
}


type BranchProgressRow = {
  branch_id: number
  furthest_reached_lesson_id: number | null
  reached_end: boolean
}

type PrerequisiteRow = {
  lesson_id: number
  prerequisite_lesson_id: number
}

// ============================================
// Student Learning Map
// ============================================

export async function getStudentLearningMap(
  topicId: number
): Promise<StudentLearningMap> {
  // 1. Identify the authenticated student.
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser()

  if (userError) throw userError

  if (!user) {
    throw new Error('You must be logged in to view this learning map.')
  }

  // 2. Get the active topic.
  const { data: topicRow, error: topicError } = await supabase
    .from('topics')
    .select(
      'id, title, description, display_order, archived_at, tree_revision'
    )
    .eq('id', topicId)
    .is('archived_at', null)
    .maybeSingle()

  if (topicError) throw topicError

  if (!topicRow) {
    throw new Error('This topic does not exist or is no longer available.')
  }

  const topic: LearningTopic = {
    id: Number(topicRow.id),
    title: topicRow.title,
    description: topicRow.description ?? '',
    displayOrder: Number(topicRow.display_order),
    archivedAt: topicRow.archived_at,
    treeRevision: Number(topicRow.tree_revision ?? 1),
  }

  // 3. Get active branches.
  const { data: branchRows, error: branchError } = await supabase
    .from('learning_branches')
    .select('id, topic_id, name, branch_type, archived_at')
    .eq('topic_id', topicId)
    .is('archived_at', null)
    .order('id')

  if (branchError) throw branchError

  const branches: LearningBranch[] = (branchRows ?? []).map(branch => ({
    id: Number(branch.id),
    topicId: Number(branch.topic_id),
    name: branch.name,
    branchType: branch.branch_type as 'main' | 'optional',
    archivedAt: branch.archived_at,
  }))

  if (branches.length === 0) {
    return {
      topic,
      branches: [],
      nodes: [],
      connections: [],
      lessonStatuses: {},
    }
  }

  const branchIds = branches.map(branch => branch.id)

  // 4. Get active lesson placements.
  const { data: nodeRows, error: nodeError } = await supabase
    .from('learning_nodes')
    .select('id, branch_id, lesson_id, position, x, y')
    .in('branch_id', branchIds)
    .is('removed_at', null)
    .order('position')

  if (nodeError) throw nodeError

  const placedLessonIds = [
    ...new Set((nodeRows ?? []).map(node => Number(node.lesson_id))),
  ]

  if (placedLessonIds.length === 0) {
    return {
      topic,
      branches,
      nodes: [],
      connections: [],
      lessonStatuses: {},
    }
  }

  // 5. Get published lessons belonging to this topic.
  const { data: lessonRows, error: lessonError } = await supabase
    .from('lessons')
    .select('id, title, description, estimated_minutes')
    .in('id', placedLessonIds)
    .eq('topic_id', topicId)
    .eq('is_published', true)

  if (lessonError) throw lessonError

  const lessonById = new Map(
    (lessonRows ?? []).map(lesson => [
      Number(lesson.id),
      {
        id: Number(lesson.id),
        title: lesson.title,
        description: lesson.description ?? '',
        estimatedMinutes: Number(lesson.estimated_minutes ?? 0),
        isPublished: true,
      },
    ])
  )

  // Ignore placements whose lessons are unpublished or unavailable.
  const nodes: LearningNode[] = (nodeRows ?? [])
    .filter(node => lessonById.has(Number(node.lesson_id)))
    .map(node => ({
      id: Number(node.id),
      branchId: Number(node.branch_id),
      lessonId: Number(node.lesson_id),
      position: Number(node.position),
      x: node.x === null ? null : Number(node.x),
      y: node.y === null ? null : Number(node.y),
      lesson: lessonById.get(Number(node.lesson_id))!,
    }))

  if (nodes.length === 0) {
    return {
      topic,
      branches,
      nodes: [],
      connections: [],
      lessonStatuses: {},
    }
  }

  const nodeIds = nodes.map(node => node.id)
  const lessonIds = [...new Set(nodes.map(node => node.lessonId))]

  // 6. Get connections between active placements.
  const { data: connectionRows, error: connectionError } = await supabase
    .from('learning_connections')
    .select('id, from_node_id, to_node_id, connection_type')
    .in('from_node_id', nodeIds)

  if (connectionError) throw connectionError

  const activeNodeIds = new Set(nodeIds)

  const connections: LearningConnection[] = (connectionRows ?? [])
    .filter(connection =>
      activeNodeIds.has(Number(connection.to_node_id))
    )
    .map(connection => ({
      id: Number(connection.id),
      fromNodeId: Number(connection.from_node_id),
      toNodeId: Number(connection.to_node_id),
      connectionType: connection.connection_type as
        | 'sequence'
        | 'branch_entry',
    }))

  // 7. Get this student's branch progression.
  const { data: branchProgressRows, error: branchProgressError } =
    await supabase
      .from('learning_branch_progress')
      .select('branch_id, furthest_reached_lesson_id, reached_end')
      .eq('user_id', user.id)
      .in('branch_id', branchIds)

  if (branchProgressError) throw branchProgressError

  const branchProgressById = new Map<number, BranchProgressRow>(
    (branchProgressRows ?? []).map(progress => [
      Number(progress.branch_id),
      {
        branch_id: Number(progress.branch_id),
        furthest_reached_lesson_id:
          progress.furthest_reached_lesson_id === null
            ? null
            : Number(progress.furthest_reached_lesson_id),
        reached_end: progress.reached_end,
      },
    ])
  )

  // 8. Get prerequisites for lessons in this map.
  const { data: prerequisiteRows, error: prerequisiteError } =
    await supabase
      .from('lesson_prerequisites')
      .select('lesson_id, prerequisite_lesson_id')
      .in('lesson_id', lessonIds)

  if (prerequisiteError) throw prerequisiteError

  const prerequisites: PrerequisiteRow[] = (prerequisiteRows ?? []).map(
    row => ({
      lesson_id: Number(row.lesson_id),
      prerequisite_lesson_id: Number(row.prerequisite_lesson_id),
    })
  )

  // A prerequisite can belong to a lesson outside this topic.
  const progressLessonIds = [
    ...new Set([
      ...lessonIds,
      ...prerequisites.map(row => row.prerequisite_lesson_id),
    ]),
  ]

  // 9. Get this student's lesson progress.
  const { data: lessonProgressRows, error: lessonProgressError } =
    await supabase
      .from('lesson_progress')
      .select('lesson_id, status')
      .eq('user_id', user.id)
      .in('lesson_id', progressLessonIds)

  if (lessonProgressError) throw lessonProgressError

  const lessonProgressById = new Map<number, string>(
    (lessonProgressRows ?? []).map(progress => [
      Number(progress.lesson_id),
      progress.status,
    ])
  )

  const completedLessonIds = new Set(
    [...lessonProgressById.entries()]
      .filter(([, status]) => status === 'completed')
      .map(([lessonId]) => lessonId)
  )

  // 10. Group nodes by branch and sort by active position.
  const nodesByBranch = new Map<number, LearningNode[]>()

  for (const node of nodes) {
    const branchNodes = nodesByBranch.get(node.branchId) ?? []

    branchNodes.push(node)
    nodesByBranch.set(node.branchId, branchNodes)
  }

  for (const branchNodes of nodesByBranch.values()) {
    branchNodes.sort((a, b) => a.position - b.position)
  }

  // 11. Determine which optional branches have been unlocked.
  const optionalBranchUnlocked = new Map<number, boolean>()

  for (const branch of branches) {
    if (branch.branchType !== 'optional') continue

    const entryConnection = connections.find(connection => {
      if (connection.connectionType !== 'branch_entry') {
        return false
      }

      const targetNode = nodes.find(
        node => node.id === connection.toNodeId
      )

      return targetNode?.branchId === branch.id
    })

    if (!entryConnection) {
      optionalBranchUnlocked.set(branch.id, false)
      continue
    }

    const sourceNode = nodes.find(
      node => node.id === entryConnection.fromNodeId
    )

    optionalBranchUnlocked.set(
      branch.id,
      sourceNode
        ? completedLessonIds.has(sourceNode.lessonId)
        : false
    )
  }

  // 12. Calculate status for every placement.
  const lessonStatuses: Record<number, StudentLessonStatus> = {}

  for (const branch of branches) {
    const branchNodes = nodesByBranch.get(branch.id) ?? []
    const branchProgress = branchProgressById.get(branch.id)

    const furthestLessonId =
      branchProgress?.furthest_reached_lesson_id ?? null

    const furthestNode = furthestLessonId === null
      ? null
      : branchNodes.find(node => node.lessonId === furthestLessonId) ?? null

    // The RPC rejects a milestone that no longer exists in the
    // active branch. Do not silently unlock the first lesson.
    if (furthestLessonId !== null && !furthestNode) {
      throw new Error(
        `Learning progress for branch "${branch.name}" is out of sync with the active learning map.`
      )
    }

    const isOptionalLocked =
      branch.branchType === 'optional' &&
      optionalBranchUnlocked.get(branch.id) !== true

    for (const node of branchNodes) {
      const personalStatus = lessonProgressById.get(node.lessonId)

      // Completed and in-progress lessons retain their status.
      // The RPC allows these students to revisit or resume them.
      if (personalStatus === 'completed') {
        lessonStatuses[node.id] = 'completed'
        continue
      }

      if (personalStatus === 'in_progress') {
        lessonStatuses[node.id] = 'in_progress'
        continue
      }

      // Optional branch entry must be completed first.
      if (isOptionalLocked) {
        lessonStatuses[node.id] = 'locked'
        continue
      }

      // Match student_start_lesson_before_branch_archive:
      // - With no milestone, only position 1 is initially reachable.
      // - With a milestone, positions up to that milestone are reachable.
      const isReached = furthestNode
        ? node.position <= furthestNode.position
        : node.position === 1

      if (!isReached) {
        lessonStatuses[node.id] = 'locked'
        continue
      }

      // Prerequisites are checked when starting a new lesson.
      const lessonPrerequisites = prerequisites.filter(
        prerequisite => prerequisite.lesson_id === node.lessonId
      )

      const hasUncompletedPrerequisite = lessonPrerequisites.some(
        prerequisite =>
          !completedLessonIds.has(prerequisite.prerequisite_lesson_id)
      )

      lessonStatuses[node.id] = hasUncompletedPrerequisite
        ? 'locked'
        : 'available'
    }
  }

  return {
    topic,
    branches,
    nodes,
    connections,
    lessonStatuses,
  }
}
