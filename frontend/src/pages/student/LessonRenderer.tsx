import { useState } from 'react'

import type { Lesson } from '../../services/mockLessonService'
import LessonContentBlock from './LessonContentBlock'

type Props = {
  lesson: Lesson
  reviewMode: boolean
  completing: boolean
  onComplete: () => Promise<void>
  onExit: () => void
}

export default function LessonRenderer({
  lesson,
  reviewMode,
  completing,
  onComplete,
  onExit,
}: Props) {
  const [sectionIndex, setSectionIndex] = useState(0)

  const sections = lesson.sections
  const currentSection = sections[sectionIndex]
  const totalSections = sections.length
  const isLastSection = sectionIndex === totalSections - 1

  const progress = totalSections > 0
    ? Math.round(((sectionIndex + 1) / totalSections) * 100)
    : 0

  if (totalSections === 0) {
    return (
      <main className="student-lesson">
        <div className="student-lesson__card">
          <h1>{lesson.title}</h1>
          <p>This lesson does not contain any sections yet.</p>
          <button type="button" onClick={onExit}>
            Back to learning map
          </button>
        </div>
      </main>
    )
  }

  return (
    <main className="student-lesson">
      <header className="student-lesson__header">
        <button
          type="button"
          className="student-lesson__back"
          onClick={onExit}
        >
          ← Back to learning map
        </button>

        <div className="student-lesson__header-info">
          <span>{lesson.topic}</span>
          <h1>{lesson.title}</h1>
        </div>

        {reviewMode && (
          <span className="student-lesson__review-label">
            Review mode
          </span>
        )}
      </header>

      <div className="student-lesson__progress">
        <div className="student-lesson__progress-info">
          <span>
            Section {sectionIndex + 1} of {totalSections}
          </span>
          <strong>{progress}%</strong>
        </div>

        <div className="student-lesson__progress-track">
          <span style={{ width: `${progress}%` }} />
        </div>
      </div>

      <article className="student-lesson__content">
        <span className="student-lesson__section-number">
          SECTION {sectionIndex + 1}
        </span>

        <h2>{currentSection.title}</h2>

        <div className="student-lesson__blocks">
          {currentSection.blocks.map(block => (
            <LessonContentBlock key={block.id} block={block} />
          ))}
        </div>
      </article>

      <footer className="student-lesson__navigation">
        <button
          type="button"
          className="student-lesson__secondary-button"
          disabled={sectionIndex === 0 || completing}
          onClick={() => setSectionIndex(index => index - 1)}
        >
          Previous
        </button>

        {isLastSection ? (
          reviewMode ? (
            <button
              type="button"
              className="student-lesson__primary-button"
              onClick={onExit}
            >
              Back to learning map
            </button>
          ) : (
            <button
              type="button"
              className="student-lesson__primary-button"
              disabled={completing}
              onClick={() => void onComplete()}
            >
              {completing ? 'Completing...' : 'Complete lesson'}
            </button>
          )
        ) : (
          <button
            type="button"
            className="student-lesson__primary-button"
            disabled={completing}
            onClick={() => setSectionIndex(index => index + 1)}
          >
            Next section →
          </button>
        )}
      </footer>
    </main>
  )
}