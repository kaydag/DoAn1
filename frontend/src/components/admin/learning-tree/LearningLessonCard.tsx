
import type { CSSProperties } from 'react'

import type { LearningMapLesson } from '../../../services/learningMapService'
import type { StudentLessonStatus } from '../../../services/studentLearningMapService'

type LearningLessonCardProps = {
  lesson: LearningMapLesson
  nodeId: number
  position: number
  branchType: 'main' | 'optional'
  selected?: boolean
  archived?: boolean
  offset?: { x: number; y: number }
  studentStatus?: StudentLessonStatus
  onClick?: (element: HTMLButtonElement) => void
}

const STUDENT_STATUS_LABELS: Record<StudentLessonStatus, string> = {
  completed: '✓ Completed · Review anytime',
  in_progress: '↻ In progress · Continue learning',
  available: '▶ Ready to start',
  locked: '🔒 Complete the previous lesson first',
}

export default function LearningLessonCard({
  lesson,
  nodeId,
  position,
  branchType,
  selected = false,
  archived = false,
  offset,
  studentStatus,
  onClick,
}: LearningLessonCardProps) {
  const style: CSSProperties = {
    transform: `translate(${offset?.x ?? 0}px, ${offset?.y ?? 0}px)`,
  }

  const isLocked = studentStatus === 'locked'
  const isDisabled = archived || isLocked

  return (
    <button
      type="button"
      data-node-id={nodeId}
      data-status={studentStatus}
      className={[
        'learning-lesson-card',
        `learning-lesson-card--${branchType}`,
        selected ? 'is-selected' : '',
        archived ? 'is-archived' : '',
        studentStatus ? `is-${studentStatus.replace('_', '-')}` : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={style}
      onClick={event => onClick?.(event.currentTarget)}
      disabled={isDisabled}
      aria-label={`${lesson.title}${studentStatus ? `: ${STUDENT_STATUS_LABELS[studentStatus]}` : ''}`}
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

        {studentStatus && !archived && (
          <span className="learning-lesson-card__status">
            {STUDENT_STATUS_LABELS[studentStatus]}
          </span>
        )}
      </span>

      {selected && (
        <span className="learning-lesson-card__selected">
          Selected
        </span>
      )}
    </button>
  )
}
