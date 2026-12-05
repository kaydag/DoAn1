
export type DashboardActivity = {
  icon: string
  title: string
  detail: string
  points: string
}

export type DashboardWeekDay = {
  day: string
  label: string
  done: boolean
}

export type DashboardPageData = {
  level: number
  streak: number
  completedLessons: number
  totalLessons: number
  pointsThisWeek: number

  currentLesson: {
    topic: string
    title: string
    description: string
    lessonNumber: number
    totalInTopic: number
    duration: string
  }

  dailyChallenge: {
    title: string
    description: string
    reward: number
  }

  weekDays: DashboardWeekDay[]
  learningDays: number
  totalLearningDays: number

  activities: DashboardActivity[]
}

const mockDashboardData: DashboardPageData = {
  level: 4,
  streak: 5,
  completedLessons: 12,
  totalLessons: 24,
  pointsThisWeek: 120,

  currentLesson: {
    topic: 'Recycling',
    title: 'Sort it right.',
    description:
      'Learn what belongs in each bin — and why a quick rinse matters.',
    lessonNumber: 3,
    totalInTopic: 4,
    duration: '6 min',
  },

  dailyChallenge: {
    title: 'Bring your own bottle!',
    description:
      'Take a reusable bottle on your next outing. One less single-use bottle is a little win.',
    reward: 30,
  },

  weekDays: [
    { day: 'M', label: 'Mon', done: true },
    { day: 'T', label: 'Tue', done: true },
    { day: 'W', label: 'Wed', done: true },
    { day: 'T', label: 'Thu', done: false },
    { day: 'F', label: 'Fri', done: false },
  ],

  learningDays: 3,
  totalLearningDays: 5,

  activities: [
    {
      icon: '🌱',
      title: 'Completed "Switch to smarter lighting"',
      detail: 'Today · Energy lesson',
      points: '+40',
    },
    {
      icon: '♻️',
      title: 'Used a reusable shopping bag',
      detail: 'Yesterday · Green action',
      points: '+20',
    },
    {
      icon: '💧',
      title: 'Passed the "Save every drop" quiz',
      detail: 'Monday · 3 of 3 correct',
      points: '+60',
    },
  ],
}

export async function getDashboardPageData(): Promise<DashboardPageData> {
  // Mock service for now.
  // Later, replace this implementation with a real API request.
  return mockDashboardData
}
