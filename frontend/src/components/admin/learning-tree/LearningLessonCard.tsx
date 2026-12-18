
import type { CSSProperties } from 'react'

import type { LearningMapLesson } from '../../../services/learningMapService'

type LearningLessonCardProps = {
  lesson: LearningMapLesson
  nodeId: number
  position: number
  branchType: 'main' | 'optional'
  selected?: boolean
  archived?: boolean
  offset?: { x: number; y: number }
  onClick?: (element: HTMLButtonElement) => void
}

export default function LearningLessonCard({
  lesson,
  nodeId,
  position,
  branchType,
  selected = false,
  archived = false,
  offset,
  onClick,
}: LearningLessonCardProps) {
  const style: CSSProperties = {
    transform: `translate(${offset?.x ?? 0}px, ${offset?.y ?? 0}px)`,
  }

  return (
    <button
      type="button"
      data-node-id={nodeId}
      className={[
        'learning-lesson-card',
        `learning-lesson-card--${branchType}`,
        selected ? 'is-selected' : '',
        archived ? 'is-archived' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={style}
      onClick={event => onClick?.(event.currentTarget)}
      disabled={archived}
    >
      <span className="learning-lesson-card__number">
        {position}
      </span>

      <span className="learning-lesson-card__content">
        <span className="learning-lesson-card__title">
          {lesson.title}
        </span>

        {lesson.description && (
          <span className="learning-lesson-card__description">
            {lesson.description}
          </span>
        )}

        <span className="learning-lesson-card__meta">
          {lesson.estimatedMinutes > 0
            ? `${lesson.estimatedMinutes} min`
            : 'Lesson'}
          {archived && ' · Archived'}
        </span>
      </span>

      {selected && (
        <span className="learning-lesson-card__selected">
          Selected
        </span>
      )}
    </button>
  )
}
