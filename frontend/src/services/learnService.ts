
export type LearnUser = {
  name: string
  level: number
  points: number
  completedLessons: number
  totalLessons: number
}

export type LearnTopic = {
  id: string
  title: string
  completedLessons: number
  totalLessons: number
  description: string
  nextLesson: string
  tone: 'sage' | 'yellow' | 'blue' | 'peach'
  featured: boolean
  image: string
}

export type LearnPageData = {
  user: LearnUser
  topics: LearnTopic[]
}

// Mock data.
// Later, replace this implementation with Supabase/API requests.
// The page does not need to change when that happens.
const mockLearnPageData: LearnPageData = {
  user: {
    name: 'Jamie Lee',
    level: 4,
    points: 1240,
    completedLessons: 12,
    totalLessons: 24,
  },

  topics: [
    {
      id: 'recycling',
      title: 'Recycling',
      completedLessons: 2,
      totalLessons: 4,
      description: 'Less waste. More second chances.',
      nextLesson: 'Sort it right',
      tone: 'sage',
      featured: true,
      image: '/green-habit-hero.png',
    },
    {
      id: 'energy',
      title: 'Energy',
      completedLessons: 3,
      totalLessons: 4,
      description: 'A smarter, lighter-powered home.',
      nextLesson: 'Make clean energy count',
      tone: 'yellow',
      featured: false,
      image: '/green-habit-hero.png',
    },
    {
      id: 'water',
      title: 'Water',
      completedLessons: 2,
      totalLessons: 4,
      description: 'Make every drop go further.',
      nextLesson: 'Water-wise everyday routines',
      tone: 'blue',
      featured: false,
      image: '/green-habit-hero.png',
    },
    {
      id: 'transportation',
      title: 'Transportation',
      completedLessons: 1,
      totalLessons: 4,
      description: 'Find a greener way to get there.',
      nextLesson: 'Choose public transport',
      tone: 'blue',
      featured: false,
      image: '/green-habit-hero.png',
    },
    {
      id: 'food',
      title: 'Food',
      completedLessons: 3,
      totalLessons: 4,
      description: 'Eat well. Waste a little less.',
      nextLesson: 'Love your leftovers',
      tone: 'peach',
      featured: false,
      image: '/green-habit-hero.png',
    },
    {
      id: 'shopping',
      title: 'Shopping',
      completedLessons: 1,
      totalLessons: 4,
      description: 'Buy less. Choose thoughtfully.',
      nextLesson: 'Second-hand first',
      tone: 'peach',
      featured: false,
      image: '/green-habit-hero.png',
    },
  ],
}

// Mock API function.
// Components should call this function instead of importing mock data.
export async function getLearnPageData(): Promise<LearnPageData> {
  return mockLearnPageData
}
