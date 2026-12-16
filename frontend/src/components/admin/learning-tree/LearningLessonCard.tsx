
import type { LearningMapLesson } from '../../../services/learningMapService'

type LearningLessonCardProps = {
  lesson: LearningMapLesson
  position: number
  branchType: 'main' | 'optional'
  selected?: boolean
  archived?: boolean
  onClick?: (element: HTMLButtonElement) => void
}

export default function LearningLessonCard({
  lesson,
  position,
  branchType,
  selected = false,
  archived = false,
  onClick,
}: LearningLessonCardProps) {
  return (
    <button
      type="button"
      className={[
        'learning-lesson-card',
        `learning-lesson-card--${branchType}`,
        selected ? 'is-selected' : '',
        archived ? 'is-archived' : '',
      ]
        .filter(Boolean)
        .join(' ')}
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
