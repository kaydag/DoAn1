import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import '../../styles/StudentLesson.css'

import {
  getLessonById,
  getPrerequisitesFromSupabase,
} from '../../services/lessonService'

import {
  getStudentLearningMap,
  type StudentLessonStatus,
} from '../../services/studentLearningMapService'

import type {
  Lesson,
  Prerequisite,
} from '../../services/mockLessonService'

import { supabase } from '../../lib/supabase'

import LessonIntroduction from './LessonIntroduction'
import LessonRenderer from './LessonRenderer'

type ViewMode = 'introduction' | 'renderer' | 'completed'

export default function StudentLessonPage() {
  const { topicId, lessonId } = useParams<{
    topicId: string
    lessonId: string
  }>()

  const navigate = useNavigate()

  const parsedTopicId = Number(topicId)
  const parsedLessonId = Number(lessonId)

  const validIds =
    Number.isSafeInteger(parsedTopicId) &&
    parsedTopicId > 0 &&
    Number.isSafeInteger(parsedLessonId) &&
    parsedLessonId > 0

  const [lesson, setLesson] = useState<Lesson | null>(null)
  const [prerequisites, setPrerequisites] = useState<Prerequisite[]>([])
  const [status, setStatus] = useState<StudentLessonStatus | null>(null)
  const [branchId, setBranchId] = useState<number | null>(null)

  const [view, setView] = useState<ViewMode>('introduction')
  const [reviewMode, setReviewMode] = useState(false)

  const [loading, setLoading] = useState(true)
  const [working, setWorking] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function loadLesson() {
      if (!validIds) {
        setError('Invalid lesson address.')
        setLoading(false)
        return
      }

      setLoading(true)
      setError(null)

      try {
        const [mapData, lessonData, allPrerequisites] = await Promise.all([
          getStudentLearningMap(parsedTopicId),
          getLessonById(parsedLessonId),
          getPrerequisitesFromSupabase(parsedLessonId),
        ])

        if (cancelled) return

        if (!lessonData || !lessonData.published || !lessonData.onMap) {
          throw new Error('This lesson is not currently available.')
        }

        const node = mapData.nodes.find(
          item => item.lessonId === parsedLessonId,
        )

        if (!node) {
          throw new Error('This lesson is not on the active learning map.')
        }

        const lessonStatus = mapData.lessonStatuses[node.id]

        if (!lessonStatus || lessonStatus === 'locked') {
          throw new Error('Complete the required previous lesson first.')
        }

        if (lessonData.topic !== mapData.topic.title) {
          throw new Error('This lesson does not belong to this learning topic.')
        }

        const requiredPrerequisites = allPrerequisites.filter(item =>
          lessonData.prerequisiteIds.includes(item.id),
        )

        setLesson(lessonData)
        setPrerequisites(requiredPrerequisites)
        setStatus(lessonStatus)
        setBranchId(node.branchId)

        if (lessonStatus === 'completed') {
          setReviewMode(true)
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load this lesson.',
          )
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void loadLesson()

    return () => {
      cancelled = true
    }
  }, [parsedTopicId, parsedLessonId, validIds])

  function goBack() {
    navigate(`/learn/${parsedTopicId}`)
  }

  async function startOrResumeLesson() {
    if (!lesson || !status || branchId === null) return

    setWorking(true)
    setError(null)

    try {
      if (status === 'available') {
        const { error: rpcError } = await supabase.rpc(
          'student_start_lesson',
          {
            p_lesson_id: lesson.id,
          },
        )

        if (rpcError) throw rpcError
      } else if (status === 'in_progress') {
        const { error: rpcError } = await supabase.rpc(
          'student_resume_lesson',
          {
            p_lesson_id: lesson.id,
            p_branch_id: branchId,
          },
        )

        if (rpcError) throw rpcError
      } else {
        throw new Error('This lesson cannot be started from its current status.')
      }

      setReviewMode(false)
      setView('renderer')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to open this lesson.',
      )
    } finally {
      setWorking(false)
    }
  }

  async function completeLesson() {
    if (!lesson || branchId === null || reviewMode) return

    setWorking(true)
    setError(null)

    try {
      const { error: rpcError } = await supabase.rpc(
        'student_complete_lesson',
        {
          p_lesson_id: lesson.id,
          p_branch_id: branchId,
        },
      )

      if (rpcError) throw rpcError

      setStatus('completed')
      setView('completed')
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to complete this lesson.',
      )
    } finally {
      setWorking(false)
    }
  }

  function openReview() {
    setReviewMode(true)
    setView('renderer')
  }

  if (loading) {
    return (
      <main className="student-lesson">
        <p className="student-lesson__loading">
          Loading lesson...
        </p>
      </main>
    )
  }

  if (error && !lesson) {
    return (
      <main className="student-lesson">
        <div className="student-lesson__card">
          <h1>Unable to open lesson</h1>
          <p>{error}</p>
          <Link to={`/learn/${parsedTopicId}`}>
            Back to learning map
          </Link>
        </div>
      </main>
    )
  }

  if (!lesson || !status) return null

  if (view === 'completed') {
    return (
      <main className="student-lesson">
        <section className="student-lesson__completion">
          <div className="student-lesson__completion-icon">✓</div>
          <span className="student-lesson__eyebrow">
            LESSON COMPLETED
          </span>
          <h1>Well done!</h1>
          <p>
            You've completed <strong>{lesson.title}</strong>.
            Your learning progress has been saved.
          </p>

          <button
            type="button"
            className="student-lesson__primary-button"
            onClick={goBack}
          >
            Back to learning map
          </button>

          <button
            type="button"
            className="student-lesson__secondary-button"
            onClick={openReview}
          >
            Review this lesson
          </button>
        </section>
      </main>
    )
  }

  if (view === 'renderer') {
    return (
      <>
        {error && (
          <p className="student-lesson__error" role="alert">
            {error}
          </p>
        )}

        <LessonRenderer
          lesson={lesson}
          reviewMode={reviewMode}
          completing={working}
          onComplete={completeLesson}
          onExit={goBack}
        />
      </>
    )
  }

  return (
    <LessonIntroduction
      lesson={lesson}
      prerequisites={prerequisites}
      status={status}
      loading={working}
      error={error}
      onStart={startOrResumeLesson}
      onReview={openReview}
      onBack={goBack}
    />
  )
}