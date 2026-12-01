
export type SectionType = 'text' | 'image' | 'video'

export type LessonSection = {
  id: number
  title: string
  type: SectionType
  content: string
}

export type Lesson = {
  id: number
  title: string
  topic: string
  description: string
  estimatedMinutes: number
  published: boolean
  onMap: boolean
  sections: LessonSection[]
  prerequisiteIds: number[]
}

export type Prerequisite = {
  id: number
  title: string
  topic: string
}

// Mock database
const lessons: Lesson[] = [
  {
    id: 1,
    title: 'Recognizing Different Types of Waste',
    topic: 'Waste Sorting',
    description:
      'Learn how to identify and categorize common types of household waste.',
    estimatedMinutes: 5,
    onMap: false,
    published: false,
    prerequisiteIds: [],
    sections: [
      {
        id: 1,
        title: 'Introduction',
        type: 'text',
        content:
          'Introduce the topic and explain why waste sorting matters.',
      },
      {
        id: 2,
        title: 'Understanding waste categories',
        type: 'text',
        content: 'Explain the different categories of household waste.',
      },
    ],
  },
]

const prerequisites: Prerequisite[] = [
  { id: 2, title: 'Introduction to Waste', topic: 'Waste Sorting' },
  { id: 3, title: 'Understanding Recycling', topic: 'Waste Sorting' },
  { id: 4, title: 'Saving Energy at Home', topic: 'Energy Conservation' },
  { id: 5, title: 'Water Conservation Basics', topic: 'Water Conservation' },
]

// Mock GET request
export async function getLessonById(id: number): Promise<Lesson | undefined> {
  const lesson = lessons.find((item) => item.id === id)

  return lesson ? structuredClone(lesson) : undefined
}

// Mock GET request
export async function getPrerequisites(): Promise<Prerequisite[]> {
  return structuredClone(prerequisites)
}

// Mock POST/PUT request
export async function saveLesson(
  lesson: Lesson
): Promise<Lesson> {
  const existingIndex = lessons.findIndex(
    (item) => item.id === lesson.id
  )

  if (existingIndex >= 0) {
    lessons[existingIndex] = structuredClone(lesson)
  } else {
    lessons.push(structuredClone(lesson))
  }

  return structuredClone(lesson)
}

// Mock GET request: retrieve all lessons
export async function getLessons(): Promise<Lesson[]> {
  return structuredClone(lessons)
}

// Mock POST request: create a new draft lesson
export async function createLesson(): Promise<Lesson> {
  const newLesson: Lesson = {
    id: Math.max(0, ...lessons.map((item) => item.id)) + 1,
    title: 'Untitled Lesson',
    topic: 'Waste Sorting',
    description: '',
    estimatedMinutes: 5,
    published: false,
    onMap: false,
    sections: [],
    prerequisiteIds: [],
  }

  lessons.push(newLesson)

  return structuredClone(newLesson)
}