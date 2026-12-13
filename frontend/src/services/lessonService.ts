
import { supabase } from '../lib/supabase'

import type {
  Lesson,
  LessonSection,
  ContentBlock,
  ContentBlockType,
} from './mockLessonService'


// Fetch one lesson and all its related content
export async function getLessonById(
  lessonId: number
): Promise<Lesson | null> {

  // 1. Get the lesson itself
  const { data: lesson, error: lessonError } = await supabase
    .from('lessons')
    .select('*')
    .eq('id', lessonId)
    .maybeSingle()

  if (lessonError) throw lessonError
  if (!lesson) return null

  // 2. Get the topic name, sections and prerequisites
  const [
    { data: topic, error: topicError },
    { data: sections, error: sectionsError },
    { data: prerequisites, error: prerequisitesError },
    { data: mapNode, error: mapError },
  ] = await Promise.all([
    supabase
      .from('topics')
      .select('title')
      .eq('id', lesson.topic_id)
      .single(),

    supabase
      .from('lesson_sections')
      .select('*')
      .eq('lesson_id', lessonId)
      .order('display_order'),

    supabase
      .from('lesson_prerequisites')
      .select('prerequisite_lesson_id')
      .eq('lesson_id', lessonId),

    supabase
      .from('learning_nodes')
      .select('id')
      .eq('lesson_id', lessonId)
      .is('removed_at', null)
      .maybeSingle(),
  ])

  if (topicError) throw topicError
  if (sectionsError) throw sectionsError
  if (prerequisitesError) throw prerequisitesError
  if (mapError) throw mapError

  // 3. Get content blocks belonging to these sections
  const sectionIds = (sections ?? []).map(section => section.id)

  let blocks: any[] = []

  if (sectionIds.length > 0) {
    const { data, error } = await supabase
      .from('lesson_content_blocks')
      .select('*')
      .in('section_id', sectionIds)
      .order('display_order')

    if (error) throw error
    blocks = data ?? []
  }

  // 4. Group content blocks under their sections
  const mappedSections: LessonSection[] = (sections ?? []).map(section => {
    const sectionBlocks: ContentBlock[] = blocks
      .filter(block => block.section_id === section.id)
      .map(block => ({
        id: Number(block.id),
        type: block.block_type as ContentBlockType,
        content: block.content,
        caption: block.caption ?? '',
      }))

    return {
      id: Number(section.id),
      title: section.title ?? '',
      blocks: sectionBlocks,
    }
  })

  // 5. Convert database column names into frontend property names
  return {
    id: Number(lesson.id),
    title: lesson.title,
    topic: topic.title,
    description: lesson.description ?? '',
    estimatedMinutes: lesson.estimated_minutes ?? 0,
    published: lesson.is_published,
    onMap: !!mapNode,
    sections: mappedSections,
    prerequisiteIds: (prerequisites ?? []).map(
      item => Number(item.prerequisite_lesson_id)
    ),
  }
}

export async function saveLessonToSupabase(lesson: Lesson): Promise<Lesson> {
  const { error } = await supabase.rpc('admin_save_lesson', {
    p_lesson: lesson,
  })

  if (error) throw error

  const savedLesson = await getLessonById(lesson.id)

  if (!savedLesson) {
    throw new Error('Lesson was saved but could not be reloaded.')
  }

  return savedLesson
}

export type Topic = {
  id: number
  title: string
}

export async function getTopics(): Promise<Topic[]> {
  const { data, error } = await supabase
    .from('topics')
    .select('id, title')
    .order('display_order')
    .order('id')

  if (error) throw error

  return (data ?? []).map(topic => ({
    id: Number(topic.id),
    title: topic.title,
  }))
}

import type { Prerequisite } from './mockLessonService'

export async function getPrerequisitesFromSupabase(
  currentLessonId: number
): Promise<Prerequisite[]> {
  const { data: lessons, error: lessonsError } = await supabase
    .from('lessons')
    .select('id, title, topic_id')
    .neq('id', currentLessonId)
    .order('id')

  if (lessonsError) throw lessonsError

  const { data: topics, error: topicsError } = await supabase
    .from('topics')
    .select('id, title')

  if (topicsError) throw topicsError

  const topicNames = new Map(
    (topics ?? []).map(item => [Number(item.id), item.title])
  )

  return (lessons ?? []).map(item => ({
    id: Number(item.id),
    title: item.title,
    topic: topicNames.get(Number(item.topic_id)) ?? 'Unknown topic',
  }))
}

// Fetch all lessons
export async function getLessonsFromSupabase(): Promise<Lesson[]> {
  const { data, error } = await supabase
    .from('lessons')
    .select('id')
    .order('id')

  if (error) throw error

  const lessons = await Promise.all(
    (data ?? []).map(item => getLessonById(Number(item.id)))
  )

  return lessons.filter(
    (lesson): lesson is Lesson => lesson !== null
  )
}

export async function createLessonInSupabase(): Promise<Lesson> {
  // Get the first available topic.
  const { data: topic, error: topicError } = await supabase
    .from('topics')
    .select('id, title')
    .order('display_order')
    .order('id')
    .limit(1)
    .single()

  if (topicError) throw topicError

  // Create an unpublished lesson.
  const { data: lesson, error: lessonError } = await supabase
    .from('lessons')
    .insert({
      topic_id: topic.id,
      title: 'Untitled Lesson',
      is_published: false,
    })
    .select('id')
    .single()

  if (lessonError) throw lessonError

  const createdLesson = await getLessonById(Number(lesson.id))

  if (!createdLesson) {
    throw new Error('Lesson was created but could not be loaded.')
  }
  console.log('NEWLY CREATED LESSON ID:', lesson.id)

  return createdLesson
}