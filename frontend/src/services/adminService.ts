
import { supabase } from '../lib/supabase'

export type AdminStats = {
  totalAccounts: number
  totalLessons: number
  totalResources: number
  totalQuizzes: number
  totalGreenActions: number
  pendingSuggestions: number
}

export type Suggestion = {
  id: number
  title: string
  submittedBy: string
  category: string
  date: string
}

type AdminSuggestionRow = {
  id: number
  student_name: string
  category: string
  title: string
  status: string
  created_at: string
}

export async function getAdminStats(): Promise<AdminStats> {
  const { data, error } = await supabase.rpc(
    'admin_get_dashboard_stats',
  )

  if (error) {
    console.error('Failed to fetch admin dashboard stats:', error)
    throw error
  }

  if (!data) {
    throw new Error('Dashboard statistics were not returned.')
  }

  return data as AdminStats
}

function formatSuggestionDate(dateString: string): string {
  const date = new Date(dateString)

  if (Number.isNaN(date.getTime())) {
    return 'Unknown date'
  }

  const today = new Date()
  const yesterday = new Date()
  yesterday.setDate(today.getDate() - 1)

  const isSameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()

  if (isSameDay(date, today)) return 'Today'
  if (isSameDay(date, yesterday)) return 'Yesterday'

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export async function getPendingSuggestions(): Promise<Suggestion[]> {
  const { data, error } = await supabase.rpc(
    'admin_get_suggestions',
  )

  if (error) {
    console.error('Failed to fetch admin suggestions:', error)
    throw error
  }

  const rows = (data ?? []) as AdminSuggestionRow[]

  return rows
    .filter((suggestion) => suggestion.status === 'pending')
    .map((suggestion) => ({
      id: suggestion.id,
      title: suggestion.title,
      submittedBy: suggestion.student_name,
      category: suggestion.category,
      date: formatSuggestionDate(suggestion.created_at),
    }))
    .slice(0, 5)
}
