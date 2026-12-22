
import { supabase } from '../lib/supabase'

export type SuggestionCategory =
  | 'lesson'
  | 'green_action'
  | 'points'
  | 'complaint'
  | 'other'

export type SuggestionStatus =
  | 'pending'
  | 'under_review'
  | 'responded'
  | 'accepted'
  | 'rejected'
  | 'withdrawn'

export type Suggestion = {
  id: number
  user_id: string
  category: SuggestionCategory
  title: string
  description: string
  status: SuggestionStatus
  admin_response: string | null
  reviewed_by: string | null
  reviewed_at: string | null
  created_at: string
  updated_at: string
}

export type AdminSuggestion = Suggestion & {
  student_name: string
}

export type SuggestionInput = {
  category: SuggestionCategory
  title: string
  description: string
}

function requireRpcId(data: number | string | null): number {
  if (data === null || data === undefined) {
    throw new Error('The operation completed without returning a suggestion ID.')
  }

  return Number(data)
}

export async function getMySuggestions(): Promise<Suggestion[]> {
  const { data, error } = await supabase
    .from('suggestions')
    .select(`
      id,
      user_id,
      category,
      title,
      description,
      status,
      admin_response,
      reviewed_by,
      reviewed_at,
      created_at,
      updated_at
    `)
    .order('created_at', { ascending: false })

  if (error) throw error

  return (data ?? []) as Suggestion[]
}

export async function submitSuggestion(
  input: SuggestionInput,
): Promise<number> {
  const { data, error } = await supabase.rpc(
    'student_submit_suggestion',
    {
      p_category: input.category,
      p_title: input.title.trim(),
      p_description: input.description.trim(),
    },
  )

  if (error) throw error

  return requireRpcId(data)
}

export async function updateSuggestion(
  id: number,
  input: SuggestionInput,
): Promise<number> {
  const { data, error } = await supabase.rpc(
    'student_update_suggestion',
    {
      p_suggestion_id: id,
      p_category: input.category,
      p_title: input.title.trim(),
      p_description: input.description.trim(),
    },
  )

  if (error) throw error

  return requireRpcId(data)
}

export async function withdrawSuggestion(id: number): Promise<number> {
  const { data, error } = await supabase.rpc(
    'student_withdraw_suggestion',
    {
      p_suggestion_id: id,
    },
  )

  if (error) throw error

  return requireRpcId(data)
}

export async function getAdminSuggestions(): Promise<AdminSuggestion[]> {
  const { data, error } = await supabase.rpc('admin_get_suggestions')

  if (error) throw error

  return (data ?? []) as AdminSuggestion[]
}

export async function reviewSuggestion(
  id: number,
  status: Exclude<SuggestionStatus, 'pending' | 'withdrawn'>,
  adminResponse: string,
): Promise<number> {
  const { data, error } = await supabase.rpc(
    'admin_review_suggestion',
    {
      p_suggestion_id: id,
      p_status: status,
      p_admin_response: adminResponse.trim() || null,
    },
  )

  if (error) throw error

  return requireRpcId(data)
}
