
import { supabase } from '../lib/supabase'

export type AdminGreenActionCategory = {
  id: number
  slug: string
  name: string
  icon: string
  color: string
}

export type AdminGreenAction = {
  id: number
  title: string
  description: string | null
  points: number
  is_active: boolean
  is_repeatable: boolean
  category_id: number | null
  category: AdminGreenActionCategory | null
  has_details: boolean
  created_at: string
}

export async function getAdminGreenActionCategories(): Promise<
  AdminGreenActionCategory[]
> {
  const { data, error } = await supabase
    .from('green_action_categories')
    .select('id, slug, name, icon, color')
    .order('id')

  if (error) throw error

  return (data ?? []) as AdminGreenActionCategory[]
}

export async function getAdminGreenActions(): Promise<
  AdminGreenAction[]
> {
  const { data, error } = await supabase
    .from('green_actions')
    .select(`
      id,
      title,
      description,
      points,
      is_active,
      is_repeatable,
      category_id,
      created_at,
      category:green_action_categories (
        id,
        slug,
        name,
        icon,
        color
      ),
      details:green_action_details (
        action_id
      )
    `)
    .order('created_at', { ascending: false })

  if (error) throw error

  return (data ?? []).map((row: any) => ({
    ...row,
    category: Array.isArray(row.category)
      ? row.category[0] ?? null
      : row.category ?? null,
    has_details: Array.isArray(row.details)
      ? row.details.length > 0
      : !!row.details,
  }))
}

export async function setAdminGreenActionStatus(
  actionId: number,
  isActive: boolean,
): Promise<void> {
  const { error } = await supabase
    .from('green_actions')
    .update({ is_active: isActive })
    .eq('id', actionId)

  if (error) throw error
}


export type AdminGreenActionLesson = {
  id: number
  title: string
  is_published: boolean
}

export type AdminGreenActionEditorData = {
  id: number
  title: string
  description: string | null
  points: number
  is_active: boolean
  is_repeatable: boolean
  category_id: number | null
  why_it_matters: string
  instructions: string[]
  tips: string[]
  lesson_ids: number[]
}

export type SaveAdminGreenActionInput = {
  title: string
  description: string | null
  points: number
  is_active: boolean
  is_repeatable: boolean
  category_id: number
  why_it_matters: string
  instructions: string[]
  tips: string[]
  lesson_ids: number[]
}

export async function getAdminGreenActionLessons(): Promise<
  AdminGreenActionLesson[]
> {
  const { data, error } = await supabase
    .from('lessons')
    .select('id, title, is_published')
    .eq('is_published', true)
    .order('title')

  if (error) throw error

  return (data ?? []) as AdminGreenActionLesson[]
}

export async function getAdminGreenActionForEditor(
  actionId: number,
): Promise<AdminGreenActionEditorData | null> {
  const { data: action, error: actionError } = await supabase
    .from('green_actions')
    .select(
      'id, title, description, points, is_active, is_repeatable, category_id',
    )
    .eq('id', actionId)
    .maybeSingle()

  if (actionError) throw actionError
  if (!action) return null

  const { data: details, error: detailsError } = await supabase
    .from('green_action_details')
    .select('why_it_matters, instructions, tips')
    .eq('action_id', actionId)
    .maybeSingle()

  if (detailsError) throw detailsError

  const { data: contents, error: contentsError } = await supabase
    .from('green_action_contents')
    .select('lesson_id')
    .eq('detail_action_id', actionId)

  if (contentsError) throw contentsError

  return {
    ...action,
    why_it_matters: details?.why_it_matters ?? '',
    instructions: Array.isArray(details?.instructions)
      ? details.instructions.filter(
          (item): item is string => typeof item === 'string',
        )
      : [],
    tips: Array.isArray(details?.tips)
      ? details.tips.filter(
          (item): item is string => typeof item === 'string',
        )
      : [],
    lesson_ids: (contents ?? []).map((item) => item.lesson_id),
  }
}

export async function saveAdminGreenAction(
  input: SaveAdminGreenActionInput,
  actionId?: number,
): Promise<number> {
  const { data, error } = await supabase.rpc('admin_save_green_action', {
    p_action_id: actionId ?? null,
    p_title: input.title.trim(),
    p_description: input.description?.trim() || null,
    p_points: input.points,
    p_is_active: input.is_active,
    p_is_repeatable: input.is_repeatable,
    p_category_id: input.category_id,
    p_why_it_matters: input.why_it_matters.trim(),
    p_instructions: input.instructions,
    p_tips: input.tips,
    p_lesson_ids: input.lesson_ids,
  })

  if (error) throw error

  if (typeof data !== 'number') {
    throw new Error('The server did not return a valid green action ID.')
  }

  return data
}
