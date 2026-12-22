
import { supabase } from '../lib/supabase'

export type GreenAction = {
  id: number
  title: string
  description: string
  points: number
  icon: string
  tone: 'blue' | 'orange' | 'green' | 'purple'
  completed: boolean
}

export type GreenActionSuggestion = {
  id: number
  title: string
  reason: string
  status: 'Pending review' | 'Approved' | 'Declined'
}

export type GreenActionsPageData = {
  previouslyCompletedCount: number
  actions: GreenAction[]
  suggestions: GreenActionSuggestion[]
}

type ActionCategory = {
  id: number
  name: string
  icon: string
  color: GreenAction['tone']
}

type ActionRow = {
  id: number
  title: string
  description: string | null
  points: number
  is_repeatable: boolean
  category: ActionCategory | null
}

type ActionLog = {
  id: number
  action_id: number
  status: string
  completed_at: string | null
}

// Temporary until the suggestions table is implemented.
let suggestions: GreenActionSuggestion[] = []

function getHcmcDayStart(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())

  const get = (type: string) =>
    parts.find((part) => part.type === type)?.value

  const date = `${get('year')}-${get('month')}-${get('day')}`

  return new Date(`${date}T00:00:00+07:00`).toISOString()
}

export async function getGreenActionsPageData(): Promise<GreenActionsPageData> {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError) throw authError
  if (!user) throw new Error('You must be logged in to view Green Actions.')

  const [actionsResult, logsResult] = await Promise.all([
    supabase
      .from('green_actions')
      .select(`
        id,
        title,
        description,
        points,
        is_repeatable,
        category:green_action_categories (
          id,
          name,
          icon,
          color
        )
      `)
      .eq('is_active', true)
      .order('id'),

    supabase
      .from('green_action_logs')
      .select('id, action_id, status, completed_at')
      .eq('user_id', user.id)
      .eq('status', 'completed')
      .not('completed_at', 'is', null),
  ])

  if (actionsResult.error) throw actionsResult.error
  if (logsResult.error) throw logsResult.error

  const actions = (actionsResult.data ?? []) as unknown as ActionRow[]
  const logs = (logsResult.data ?? []) as ActionLog[]

  const todayStart = getHcmcDayStart()

  const completedToday = new Set(
    logs
      .filter(
        (log) =>
          log.completed_at !== null &&
          log.completed_at >= todayStart,
      )
      .map((log) => log.action_id),
  )

  const completedEver = new Set(logs.map((log) => log.action_id))

  const mappedActions: GreenAction[] = actions.map((action) => ({
    id: action.id,
    title: action.title,
    description: action.description ?? '',
    points: action.points,
    icon: action.category?.icon ?? 'leaf',
    tone: action.category?.color ?? 'green',
    completed: action.is_repeatable
      ? completedToday.has(action.id)
      : completedEver.has(action.id),
  }))

  return {
    previouslyCompletedCount: logs.length,
    actions: mappedActions,
    suggestions: [...suggestions],
  }
}

export async function markGreenActionComplete(
  id: number,
): Promise<GreenAction[]> {
  const { error } = await supabase.rpc('complete_green_action', {
    p_action_id: id,
  })

  if (error) throw error

  const pageData = await getGreenActionsPageData()
  return pageData.actions
}

export async function submitGreenActionSuggestion(
  title: string,
  reason: string,
): Promise<GreenActionSuggestion> {
  const newSuggestion: GreenActionSuggestion = {
    id: Date.now(),
    title: title.trim(),
    reason: reason.trim(),
    status: 'Pending review',
  }

  suggestions = [newSuggestion, ...suggestions]

  return newSuggestion
}

export async function getMyGreenActionSuggestions(): Promise<
  GreenActionSuggestion[]
> {
  return [...suggestions]
}


export type GreenActionDetail = {
  id: number
  title: string
  description: string
  points: number
  icon: string
  category: string
  whyItMatters: string
  instructions: string[]
  tips: string[]
  relatedLessons: {
    id: number
    title: string
    description: string
  }[]
}

export async function getGreenActionDetail(
  id: number,
): Promise<GreenActionDetail | null> {
  const { data, error } = await supabase
    .from('green_actions')
    .select(`
      id,
      title,
      description,
      points,
      category:green_action_categories (
        name,
        icon
      ),
      details:green_action_details (
        why_it_matters,
        instructions,
        tips,
        contents:green_action_contents (
          lesson:lessons (
            id,
            title,
            description
          )
        )
      )
    `)
    .eq('id', id)
    .eq('is_active', true)
    .maybeSingle()

  if (error) throw error
  if (!data) return null

  const result = data as unknown as {
    id: number
    title: string
    description: string | null
    points: number
    category: {
      name: string
      icon: string
    } | null
    details: {
      why_it_matters: string | null
      instructions: unknown
      tips: unknown
      contents: {
        lesson: {
          id: number
          title: string
          description: string | null
        } | null
      }[]
    } | null
  }

  const detail = result.details

  const toStringArray = (value: unknown): string[] =>
    Array.isArray(value)
      ? value.filter((item): item is string => typeof item === 'string')
      : []

  return {
    id: result.id,
    title: result.title,
    description: result.description ?? '',
    points: result.points,
    icon: result.category?.icon ?? 'leaf',
    category: result.category?.name ?? 'General',
    whyItMatters: detail?.why_it_matters ?? '',
    instructions: toStringArray(detail?.instructions),
    tips: toStringArray(detail?.tips),
    relatedLessons: (detail?.contents ?? [])
      .flatMap((content) =>
        content.lesson
          ? [{
              id: content.lesson.id,
              title: content.lesson.title,
              description: content.lesson.description ?? '',
            }]
          : [],
      ),
  }
}
