
export type AdminStats = {
  totalAccounts: number
  totalLessons: number
  totalResources: number
  totalQuizzes: number
  totalGreenActions: number
  pendingSuggestions: number
}

// Temporary mock data
const mockStats: AdminStats = {
  totalAccounts: 1248,
  totalLessons: 36,
  totalResources: 52,
  totalQuizzes: 24,
  totalGreenActions: 18,
  pendingSuggestions: 7,
}

// Mock API call
export async function getAdminStats(): Promise<AdminStats> {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(mockStats)
    }, 500)
  })
}


// Recent activity data structure
export type RecentActivity = {
  id: number
  user: string
  action: string
  target: string
  time: string
}

// Pending suggestion data structure
export type Suggestion = {
  id: number
  title: string
  submittedBy: string
  category: string
  date: string
}

// Temporary recent activity data
const mockActivities: RecentActivity[] = [
  {
    id: 1,
    user: 'Nguyen Minh Anh',
    action: 'completed a lesson',
    target: 'Introduction to Green Living',
    time: '10 minutes ago',
  },
  {
    id: 2,
    user: 'Tran Hoang Nam',
    action: 'completed a green action',
    target: 'Used a reusable water bottle',
    time: '25 minutes ago',
  },
  {
    id: 3,
    user: 'Le Thu Ha',
    action: 'completed a quiz',
    target: 'Waste Sorting Basics',
    time: '1 hour ago',
  },
]

// Temporary suggestion data
const mockSuggestions: Suggestion[] = [
  {
    id: 1,
    title: 'Add a lesson about sustainable fashion',
    submittedBy: 'Nguyen Minh Anh',
    category: 'Learning Content',
    date: 'Today',
  },
  {
    id: 2,
    title: 'Introduce a plastic-free challenge',
    submittedBy: 'Tran Hoang Nam',
    category: 'Green Actions',
    date: 'Yesterday',
  },
  {
    id: 3,
    title: 'Add more recycling resources',
    submittedBy: 'Le Thu Ha',
    category: 'Resources',
    date: 'Yesterday',
  },
]

// Mock API calls
export async function getRecentActivities(): Promise<RecentActivity[]> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(mockActivities), 500)
  })
}

export async function getPendingSuggestions(): Promise<Suggestion[]> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(mockSuggestions), 500)
  })
}
