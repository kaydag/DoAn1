
import type { CSSProperties } from 'react'

import type {
  LearningBranch as LearningBranchType,
  LearningNode,
} from '../../../services/learningMapService'

import type { StudentLessonStatus } from '../../../services/studentLearningMapService'

import LearningLessonCard from './LearningLessonCard'

type CardOffsets = Record<number, { x: number; y: number }>

type LearningBranchProps = {
  branch: LearningBranchType
  nodes: LearningNode[]
  selectedNodeId: number | null
  readOnly?: boolean
  cardOffsets: CardOffsets
  lessonStatuses?: Record<number, StudentLessonStatus>
  containerStyle?: CSSProperties
  onSelectLesson: (
    nodeId: number,
    element: HTMLButtonElement
  ) => void
  onAddLesson?: (branchId: number) => void
}

const CARD_WIDTH = 220
const CARD_STEP = 254
const ADD_BUTTON_GAP = 14

export default function LearningBranch({
  branch,
  nodes,
  selectedNodeId,
  readOnly = false,
  cardOffsets,
  lessonStatuses,
  containerStyle,
  onSelectLesson,
  onAddLesson,
}: LearningBranchProps) {
  const sortedNodes = [...nodes]
    .filter(node => node.branchId === branch.id)
    .sort((a, b) => a.position - b.position)

  const rightmostCard = sortedNodes.reduce<{
    right: number
    top: number
  } | null>((current, node) => {
    const cardOffset = cardOffsets[node.id] ?? {
      x: 0,
      y: 0,
    }

    const candidate = {
      right:
        (node.position - 1) * CARD_STEP +
        cardOffset.x +
        CARD_WIDTH,
      top: cardOffset.y,
    }

    return !current || candidate.right > current.right
      ? candidate
      : current
  }, null)

  return (
    <section
      className={[
        'learning-branch',
        `learning-branch--${branch.branchType}`,
        branch.archivedAt ? 'is-archived' : '',
        readOnly ? 'is-read-only' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={containerStyle}
    >
      <div className="learning-branch__header">
        <div>
          <span className="learning-branch__type">
            {branch.branchType === 'main'
              ? 'MAIN PATH'
              : 'OPTIONAL PATH'}
          </span>

          <h3 className="learning-branch__name">
            {branch.name}
          </h3>
        </div>

        {branch.archivedAt && (
          <span className="learning-branch__archived">
            Archived
          </span>
        )}
      </div>

      <div className="learning-branch__sequence">
        {sortedNodes.map((node, index) => (
          <div
            className="learning-branch__item"
            key={node.id}
          >
            <LearningLessonCard
              lesson={node.lesson}
              nodeId={node.id}
              position={index + 1}
              branchType={branch.branchType}
              selected={selectedNodeId === node.id}
              archived={Boolean(branch.archivedAt)}
              offset={cardOffsets[node.id]}
              studentStatus={lessonStatuses?.[node.id]}
              onClick={element =>
                onSelectLesson(node.id, element)
              }
            />
          </div>
        ))}

        {!readOnly &&
          !branch.archivedAt &&
          onAddLesson && (
            <button
              type="button"
              className="learning-branch__add"
              style={
                rightmostCard
                  ? {
                      position: 'absolute',
                      left: rightmostCard.right + ADD_BUTTON_GAP,
                      top: rightmostCard.top,
                    }
                  : undefined
              }
              onClick={() => onAddLesson(branch.id)}
              aria-label={`Add lesson to ${branch.name}`}
            >
              <span>+</span>
              <small>Add lesson</small>
            </button>
          )}

        {sortedNodes.length === 0 && (
          <p className="learning-branch__empty">
            No lessons in this branch yet.
          </p>
        )}
      </div>
    </section>
  )
}
