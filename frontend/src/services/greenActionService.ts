
export type GreenAction = {
  id: number
  title: string
  description: string
  points: number
  icon: string
  tone: 'blue' | 'orange' | 'green'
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

const mockGreenActionsPageData: GreenActionsPageData = {
  previouslyCompletedCount: 18,

  actions: [
    {
      id: 1,
      title: 'Bring a reusable bottle',
      description: 'Refill before you leave and skip one single-use bottle.',
      points: 30,
      icon: '♧',
      tone: 'blue',
      completed: false,
    },
    {
      id: 2,
      title: 'Pack a reusable bag',
      description: 'Keep a tote by the door for your next shopping trip.',
      points: 20,
      icon: '▱',
      tone: 'orange',
      completed: false,
    },
    {
      id: 3,
      title: 'Recycle with care',
      description: 'Empty, rinse, and sort your household recyclables.',
      points: 25,
      icon: '♻',
      tone: 'green',
      completed: false,
    },
    {
      id: 4,
      title: 'Take public transport',
      description: 'Swap one car journey for a bus, tram, or train ride.',
      points: 40,
      icon: '▤',
      tone: 'blue',
      completed: false,
    },
    {
      id: 5,
      title: 'Reduce food waste',
      description: 'Use what’s in your fridge and save leftovers for later.',
      points: 35,
      icon: '♧',
      tone: 'orange',
      completed: false,
    },
  ],

  suggestions: [],
}

// Mock data is kept in memory for now.
let actions = [...mockGreenActionsPageData.actions]
let suggestions = [...mockGreenActionsPageData.suggestions]

export async function getGreenActionsPageData(): Promise<GreenActionsPageData> {
  return {
    previouslyCompletedCount:
      mockGreenActionsPageData.previouslyCompletedCount,
    actions: [...actions],
    suggestions: [...suggestions],
  }
}

export async function markGreenActionComplete(
  id: number,
): Promise<GreenAction[]> {
  actions = actions.map((action) =>
    action.id === id
      ? { ...action, completed: true }
      : action,
  )

  return [...actions]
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
