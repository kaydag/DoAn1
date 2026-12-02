
export type ContentBlockType = 'text' | 'image' | 'video'

export type ContentBlock = {
  id: number
  type: ContentBlockType
  content: string
  caption: string
}

export type LessonSection = {
  id: number
  title: string
  blocks: ContentBlock[]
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

export type Topic = {
  id: number
  name: string
}

export type LearningBranch = {
  id: number
  topicId: number
  name: string
  type: 'main' | 'optional'
}

export type LearningNode = {
  id: number
  branchId: number
  lessonId: number
  position: number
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
    published: false,
    onMap: false,
    prerequisiteIds: [],
    sections: [
      {
        id: 1,
        title: 'Introduction',
        blocks: [
          {
            id: 1,
            type: 'text',
            content:
              'Waste sorting helps us separate materials so they can be reused, recycled, or disposed of correctly.',
            caption: '',
          },
          {
            id: 2,
            type: 'image',
            content: '',
            caption: 'An example of different household waste categories.',
          },
        ],
      },
      {
        id: 2,
        title: 'Understanding waste categories',
        blocks: [
          {
            id: 3,
            type: 'text',
            content:
              'Household waste can be divided into recyclable, organic, and non-recyclable materials.',
            caption: '',
          },
        ],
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

const topics: Topic[] = [
  { id: 1, name: 'Waste Sorting' },
  { id: 2, name: 'Energy Conservation' },
  { id: 3, name: 'Water Conservation' },
]

const branches: LearningBranch[] = [
  { id: 1, topicId: 1, name: 'Main Path', type: 'main' },
  { id: 2, topicId: 1, name: 'Optional Path', type: 'optional' },
  { id: 3, topicId: 2, name: 'Main Path', type: 'main' },
  { id: 4, topicId: 2, name: 'Optional Path', type: 'optional' },
  { id: 5, topicId: 3, name: 'Main Path', type: 'main' },
  { id: 6, topicId: 3, name: 'Optional Path', type: 'optional' },
]

let learningNodes: LearningNode[] = []

// Helpers

function clone<T>(value: T): T {
  return structuredClone(value)
}

function syncLessonMapStatus() {
  lessons.forEach((lesson) => {
    lesson.onMap = learningNodes.some(
      (node) => node.lessonId === lesson.id
    )
  })
}

// Lesson API

export async function getLessonById(
  id: number
): Promise<Lesson | undefined> {
  const lesson = lessons.find((item) => item.id === id)
  return lesson ? clone(lesson) : undefined
}

export async function getPrerequisites(): Promise<Prerequisite[]> {
  return clone(prerequisites)
}

export async function getLessons(): Promise<Lesson[]> {
  syncLessonMapStatus()
  return clone(lessons)
}

export async function saveLesson(lesson: Lesson): Promise<Lesson> {
  const existingIndex = lessons.findIndex(
    (item) => item.id === lesson.id
  )

  const savedLesson = clone(lesson)

  // Map placement is managed by the learning map API,
  // not by editing lesson content.
  savedLesson.onMap = learningNodes.some(
    (node) => node.lessonId === lesson.id
  )

  if (existingIndex >= 0) {
    lessons[existingIndex] = savedLesson
  } else {
    lessons.push(savedLesson)
  }

  return clone(savedLesson)
}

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
  return clone(newLesson)
}

// Learning map API

export async function getTopics(): Promise<Topic[]> {
  return clone(topics)
}

export async function getBranches(
  topicId: number
): Promise<LearningBranch[]> {
  return clone(
    branches.filter((branch) => branch.topicId === topicId)
  )
}

export async function getMapNodes(
  topicId: number
): Promise<LearningNode[]> {
  const topicBranchIds = branches
    .filter((branch) => branch.topicId === topicId)
    .map((branch) => branch.id)

  return clone(
    learningNodes
      .filter((node) => topicBranchIds.includes(node.branchId))
      .sort((a, b) => a.position - b.position)
  )
}

export async function getAvailableLessons(
  topicName: string
): Promise<Lesson[]> {
  return clone(
    lessons.filter(
      (lesson) =>
        lesson.topic === topicName &&
        lesson.published &&
        !learningNodes.some((node) => node.lessonId === lesson.id)
    )
  )
}

export async function addLessonToBranch(
  lessonId: number,
  branchId: number
): Promise<LearningNode> {
  const lesson = lessons.find((item) => item.id === lessonId)
  const branch = branches.find((item) => item.id === branchId)

  if (!lesson || !branch) {
    throw new Error('Lesson or branch not found.')
  }

  const topic = topics.find((item) => item.id === branch.topicId)

  if (!topic || lesson.topic !== topic.name) {
    throw new Error('This lesson does not belong to the selected topic.')
  }

  if (!lesson.published) {
    throw new Error('Only published lessons can be placed on the map.')
  }

  if (learningNodes.some((node) => node.lessonId === lessonId)) {
    throw new Error('This lesson is already on the map.')
  }

  const branchNodes = learningNodes.filter(
    (node) => node.branchId === branchId
  )

  const newNode: LearningNode = {
    id: Math.max(0, ...learningNodes.map((node) => node.id)) + 1,
    branchId,
    lessonId,
    position: branchNodes.length + 1,
  }

  learningNodes.push(newNode)
  lesson.onMap = true

  return clone(newNode)
}

export async function removeLessonFromMap(
  nodeId: number
): Promise<void> {
  const node = learningNodes.find((item) => item.id === nodeId)

  if (!node) {
    throw new Error('Map node not found.')
  }

  learningNodes = learningNodes.filter((item) => item.id !== nodeId)

  syncLessonMapStatus()
  normalizeBranchPositions(node.branchId)
}

export async function moveMapNode(
  nodeId: number,
  targetBranchId: number,
  targetPosition: number
): Promise<LearningNode[]> {
  const node = learningNodes.find((item) => item.id === nodeId)
  const targetBranch = branches.find(
    (branch) => branch.id === targetBranchId
  )

  if (!node || !targetBranch) {
    throw new Error('Node or target branch not found.')
  }

  const lesson = lessons.find((item) => item.id === node.lessonId)
  const targetTopic = topics.find(
    (item) => item.id === targetBranch.topicId
  )

  if (!lesson || !targetTopic || lesson.topic !== targetTopic.name) {
    throw new Error('This lesson cannot be moved to that branch.')
  }

  const oldBranchId = node.branchId

  const oldBranchNodes = learningNodes
    .filter((item) => item.branchId === oldBranchId && item.id !== nodeId)
    .sort((a, b) => a.position - b.position)

  const targetNodes = learningNodes
    .filter((item) => item.branchId === targetBranchId && item.id !== nodeId)
    .sort((a, b) => a.position - b.position)

  node.branchId = targetBranchId

  const safePosition = Math.max(
    1,
    Math.min(targetPosition, targetNodes.length + 1)
  )

  targetNodes.splice(safePosition - 1, 0, node)

  oldBranchNodes.forEach((item, index) => {
    item.position = index + 1
  })

  targetNodes.forEach((item, index) => {
    item.position = index + 1
  })

  return clone(
    learningNodes.filter(
      (item) =>
        item.branchId === oldBranchId ||
        item.branchId === targetBranchId
    )
  )
}

function normalizeBranchPositions(branchId: number) {
  learningNodes
    .filter((node) => node.branchId === branchId)
    .sort((a, b) => a.position - b.position)
    .forEach((node, index) => {
      node.position = index + 1
    })
}
