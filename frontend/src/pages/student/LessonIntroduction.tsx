import type {
  Lesson,
  Prerequisite,
} from '../../services/mockLessonService'

import type {
  StudentLessonStatus,
} from '../../services/studentLearningMapService'

type Props = {
  lesson: Lesson
  prerequisites: Prerequisite[]
  status: StudentLessonStatus
  loading: boolean
  error: string | null
  onStart: () => void
  onReview: () => void
  onBack: () => void
}

export default function LessonIntroduction({
  lesson,
  prerequisites,
  status,
  loading,
  error,
  onStart,
  onReview,
  onBack,
}: Props) {
  const actionLabel = status === 'in_progress'
    ? 'Continue lesson'
    : status === 'completed'
      ? 'Review lesson'
      : 'Start lesson'

  return (
    <main className="student-lesson">
      <button
        type="button"
        className="student-lesson__back"
        onClick={onBack}
      >
        ← Back to learning map
      </button>

      <section className="student-lesson__introduction">
        <span className="student-lesson__eyebrow">
          {lesson.topic}
        </span>

        <h1>{lesson.title}</h1>

        {lesson.description && (
          <p className="student-lesson__description">
            {lesson.description}
          </p>
        )}

        <div className="student-lesson__metadata">
          {lesson.estimatedMinutes > 0 && (
            <span>◷ {lesson.estimatedMinutes} minutes</span>
          )}
          <span>{lesson.sections.length} sections</span>
        </div>

        {prerequisites.length > 0 && (
          <div className="student-lesson__prerequisites">
            <h2>Prerequisites</h2>
            <p>Lessons required before starting this topic:</p>

            <ul>
              {prerequisites.map(item => (
                <li key={item.id}>
                  <strong>{item.title}</strong>
                  <span>{item.topic}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {error && (
          <p className="student-lesson__error" role="alert">
            {error}
          </p>
        )}

        <div className="student-lesson__intro-actions">
          <button
            type="button"
            className="student-lesson__primary-button"
            disabled={loading}
            onClick={status === 'completed' ? onReview : onStart}
          >
            {loading ? 'Please wait...' : actionLabel}
          </button>
        </div>
      </section>
    </main>
  )
}