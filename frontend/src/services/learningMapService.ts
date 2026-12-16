
import { supabase } from '../lib/supabase'

// ============================================
// Types
// ============================================

export type LearningTopic = {
  id: number
  title: string
  description: string
  displayOrder: number
  archivedAt: string | null
  treeRevision: number
}

export type LearningBranch = {
  id: number
  topicId: number
  name: string
  branchType: 'main' | 'optional'
  archivedAt: string | null
}

export type LearningMapLesson = {
  id: number
  title: string
  description: string
  estimatedMinutes: number
  isPublished: boolean
}

export type LearningNode = {
  id: number
  branchId: number
  lessonId: number
  position: number
  x: number | null
  y: number | null
  lesson: LearningMapLesson
}

export type LearningConnection = {
  id: number
  fromNodeId: number
  toNodeId: number
  connectionType: 'sequence' | 'branch_entry'
}

export type AdminLearningMap = {
  branches: LearningBranch[]
  nodes: LearningNode[]
  connections: LearningConnection[]
}

export type SaveTopicInput = {
  id?: number
  title: string
  description?: string
  display_order?: number
}

export type SaveOptionalBranchInput = {
  id?: number
  topic_id: number
  name: string
}

// ============================================
// Learning Tree Editor - Save Payload
// ============================================

export type SaveLearningTreePayload = {
  topicId: number
  expectedRevision: number
  branches: {
    id: number | null
    name: string
    branchType: 'main' | 'optional'
    isArchived: boolean
    entryFromLessonId: number | null
    lessons: {
      lessonId: number
      position: number
      x: number | null
      y: number | null
    }[]
  }[]
  deletedBranchIds: number[]
}

export type SaveLearningTreeResult = {
  success: boolean
  topicId: number
  revision: number
}

// ============================================
// Topic Management
// ============================================

export async function getAdminTopics(): Promise<LearningTopic[]> {
  const { data, error } = await supabase
    .from('topics')
    .select(
      'id, title, description, display_order, archived_at, tree_revision'
    )
    .order('display_order')
    .order('id')

  if (error) throw error

  return (data ?? []).map(topic => ({
    id: Number(topic.id),
    title: topic.title,
    description: topic.description ?? '',
    displayOrder: Number(topic.display_order ?? 0),
    archivedAt: topic.archived_at,
    treeRevision: Number(topic.tree_revision ?? 1),
  }))
}

export async function saveTopic(
  topic: SaveTopicInput
): Promise<unknown> {
  const { data, error } = await supabase.rpc('admin_save_topic', {
    p_topic: topic,
  })

  if (error) throw error

  return data
}

export async function setTopicArchived(
  topicId: number,
  archived: boolean
): Promise<unknown> {
  const { data, error } = await supabase.rpc(
    'admin_set_topic_archived',
    {
      p_topic_id: topicId,
      p_archived: archived,
    }
  )

  if (error) throw error

  return data
}

// ============================================
// Branch Management
// ============================================

export async function saveOptionalBranch(
  branch: SaveOptionalBranchInput
): Promise<unknown> {
  const { data, error } = await supabase.rpc(
    'admin_save_optional_branch',
    {
      p_branch: branch,
    }
  )

  if (error) throw error

  return data
}

export async function deleteOptionalBranch(
  branchId: number
): Promise<unknown> {
  const { data, error } = await supabase.rpc(
    'admin_delete_optional_branch',
    {
      p_branch_id: branchId,
    }
  )

  if (error) throw error

  return data
}

// ============================================
// Admin Learning Map
// ============================================

export async function getAdminLearningMap(
  topicId: number
): Promise<AdminLearningMap> {
  // 1. Get all branches belonging to this topic.
  const { data: branchRows, error: branchError } = await supabase
    .from('learning_branches')
    .select('id, topic_id, name, branch_type, archived_at')
    .eq('topic_id', topicId)
    .order('id')

  if (branchError) throw branchError

  const branches: LearningBranch[] = (branchRows ?? []).map(branch => ({
    id: Number(branch.id),
    topicId: Number(branch.topic_id),
    name: branch.name,
    branchType: branch.branch_type,
    archivedAt: branch.archived_at,
  }))

  const branchIds = branches.map(branch => branch.id)

  if (branchIds.length === 0) {
    return { branches, nodes: [], connections: [] }
  }

  // 2. Get active lesson placements in these branches.
  const { data: nodeRows, error: nodeError } = await supabase
    .from('learning_nodes')
    .select('id, branch_id, lesson_id, position, x, y')
    .in('branch_id', branchIds)
    .is('removed_at', null)
    .order('position')

  if (nodeError) throw nodeError

  const nodeIds = (nodeRows ?? []).map(node => Number(node.id))
  const lessonIds = [
    ...new Set((nodeRows ?? []).map(node => Number(node.lesson_id))),
  ]

  if (nodeIds.length === 0) {
    return { branches, nodes: [], connections: [] }
  }

  // 3. Get lesson information for the placements.
  const { data: lessonRows, error: lessonError } = await supabase
    .from('lessons')
    .select('id, title, description, estimated_minutes, is_published')
    .in('id', lessonIds)

  if (lessonError) throw lessonError

  const lessonMap = new Map<number, LearningMapLesson>(
    (lessonRows ?? []).map(lesson => [
      Number(lesson.id),
      {
        id: Number(lesson.id),
        title: lesson.title,
        description: lesson.description ?? '',
        estimatedMinutes: Number(lesson.estimated_minutes ?? 0),
        isPublished: lesson.is_published,
      },
    ])
  )

  // 4. Attach lesson information to each node.
  const nodes: LearningNode[] = (nodeRows ?? [])
    .map(node => {
      const lesson = lessonMap.get(Number(node.lesson_id))

      if (!lesson) return null

      return {
        id: Number(node.id),
        branchId: Number(node.branch_id),
        lessonId: Number(node.lesson_id),
        position: Number(node.position),
        x: node.x === null ? null : Number(node.x),
        y: node.y === null ? null : Number(node.y),
        lesson,
      }
    })
    .filter((node): node is LearningNode => node !== null)

  // 5. Get connections between active nodes.
  const { data: connectionRows, error: connectionError } =
    await supabase
      .from('learning_connections')
      .select('id, from_node_id, to_node_id, connection_type')
      .in('from_node_id', nodeIds)
      .in('to_node_id', nodeIds)

  if (connectionError) throw connectionError

  const connections: LearningConnection[] =
    (connectionRows ?? []).map(connection => ({
      id: Number(connection.id),
      fromNodeId: Number(connection.from_node_id),
      toNodeId: Number(connection.to_node_id),
      connectionType: connection.connection_type,
    }))

  return { branches, nodes, connections }
}

// ============================================
// Unplaced Lessons
// ============================================

export async function getUnplacedLessons(
  topicId: number
): Promise<LearningMapLesson[]> {
  // 1. Get published lessons belonging to this topic.
  const { data: lessonRows, error: lessonError } = await supabase
    .from('lessons')
    .select('id, title, description, estimated_minutes, is_published')
    .eq('topic_id', topicId)
    .eq('is_published', true)
    .order('id')

  if (lessonError) throw lessonError

  if (!lessonRows || lessonRows.length === 0) {
    return []
  }

  // 2. Find lessons that already have an active map placement.
  // This checks across ALL branches, not just this topic.
  const { data: placementRows, error: placementError } = await supabase
    .from('learning_nodes')
    .select('lesson_id')
    .is('removed_at', null)

  if (placementError) throw placementError

  const placedLessonIds = new Set(
    (placementRows ?? []).map(node => Number(node.lesson_id))
  )

  // 3. Return only lessons without an active placement.
  return lessonRows
    .filter(lesson => !placedLessonIds.has(Number(lesson.id)))
    .map(lesson => ({
      id: Number(lesson.id),
      title: lesson.title,
      description: lesson.description ?? '',
      estimatedMinutes: Number(lesson.estimated_minutes ?? 0),
      isPublished: lesson.is_published,
    }))
}

// ============================================
// Learning Tree Editor - Atomic Save
// ============================================

export async function saveLearningTree(
  payload: SaveLearningTreePayload
): Promise<SaveLearningTreeResult> {
  const { data, error } = await supabase.rpc(
    'admin_save_learning_tree',
    {
      p_payload: payload,
    }
  )

  if (error) throw error

  return data as SaveLearningTreeResult
}

// ============================================
// Lesson Placement
// Existing direct-write functions
// ============================================

export async function placeLesson(
  lessonId: number,
  branchId: number,
  position?: number | null,
  entryFromNodeId?: number | null
): Promise<unknown> {
  const { data, error } = await supabase.rpc(
    'admin_place_lesson',
    {
      p_lesson_id: lessonId,
      p_branch_id: branchId,
      p_position: position ?? null,
      p_entry_from_node_id: entryFromNodeId ?? null,
    }
  )

  if (error) throw error

  return data
}

export async function removeLessonFromMap(
  nodeId: number
): Promise<unknown> {
  const { data, error } = await supabase.rpc(
    'admin_remove_lesson_from_map',
    {
      p_node_id: nodeId,
    }
  )

  if (error) throw error

  return data
}

export async function moveLesson(
  nodeId: number,
  targetBranchId: number,
  position?: number | null,
  entryFromNodeId?: number | null
): Promise<unknown> {
  const { data, error } = await supabase.rpc(
    'admin_move_lesson',
    {
      p_node_id: nodeId,
      p_target_branch_id: targetBranchId,
      p_position: position ?? null,
      p_entry_from_node_id: entryFromNodeId ?? null,
    }
  )

  if (error) throw error

  return data
}
