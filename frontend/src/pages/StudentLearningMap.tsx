import { useEffect, useState } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'

import LearningTreeCanvas from '../components/admin/learning-tree/LearningTreeCanvas'

import {
  getStudentLearningMap,
  type StudentLearningMap as StudentLearningMapData,
  type StudentLessonStatus,
} from '../services/studentLearningMapService'

import '../styles/StudentLearningMap.css'

const STATUS_LABELS: Record<StudentLessonStatus, string> = {
  completed: 'Completed · Review anytime',
  in_progress: 'In progress · Continue learning',
  available: 'Ready to start',
  locked: 'Locked · Complete the previous lesson first',
}

export default function StudentLearningMap() {
  const { topicId } = useParams<{ topicId: string }>()
  const navigate = useNavigate()

  const [mapData, setMapData] = useState<StudentLearningMapData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedNodeId, setSelectedNodeId] = useState<number | null>(null)

  const parsedTopicId = Number(topicId)
  const isValidTopicId =
    Number.isSafeInteger(parsedTopicId) && parsedTopicId > 0

  useEffect(() => {
    let cancelled = false

    async function loadMap() {
      if (!isValidTopicId) {
        setError('Invalid learning topic.')
        setLoading(false)
        return
      }

      setLoading(true)
      setError(null)

      try {
        const result = await getStudentLearningMap(parsedTopicId)

        if (!cancelled) {
          setMapData(result)
          setSelectedNodeId(null)
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load this learning map.',
          )
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void loadMap()

    return () => {
      cancelled = true
    }
  }, [parsedTopicId, isValidTopicId])

  const selectedNode = mapData?.nodes.find(
    node => node.id === selectedNodeId,
  )

  const selectedStatus = selectedNode && mapData
    ? mapData.lessonStatuses[selectedNode.id]
    : undefined

  const completedCount = mapData
    ? Object.values(mapData.lessonStatuses).filter(
        status => status === 'completed',
      ).length
    : 0

  const totalCount = mapData?.nodes.length ?? 0

  const progressPercent = totalCount > 0
    ? Math.round((completedCount / totalCount) * 100)
    : 0

  if (loading) {
    return (
      <main className="student-learning-map">
        <div className="student-learning-map__state">
          <p>Loading your learning path...</p>
        </div>
      </main>
    )
  }

  if (error || !mapData) {
    return (
      <main className="student-learning-map">
        <div className="student-learning-map__state">
          <h2>Unable to load learning path</h2>
          <p>{error ?? 'Something went wrong.'}</p>
          <Link to="/learn">Back to learning topics</Link>
        </div>
      </main>
    )
  }

  return (
    <main className="student-learning-map">
      <Link to="/learn" className="student-learning-map__back">
        ← Back to learning topics
      </Link>

      <div className="student-learning-map__top">
        <div className="student-learning-map__heading">
          <span className="student-learning-map__eyebrow">
            YOUR LEARNING PATH
          </span>

          <h1>{mapData.topic.title}</h1>

          {mapData.topic.description && (
            <p>{mapData.topic.description}</p>
          )}
        </div>

        <div className="student-learning-map__progress">
          <div className="student-learning-map__progress-top">
            <span>Your progress</span>
            <strong>{progressPercent}%</strong>
          </div>

          <div className="student-learning-map__progress-track">
            <span style={{ width: `${progressPercent}%` }} />
          </div>

          <p>
            {completedCount} of {totalCount} lessons completed
          </p>
        </div>
      </div>

      {mapData.nodes.length === 0 ? (
        <div className="student-learning-map__empty">
          <h2>No lessons available yet</h2>
          <p>This learning topic does not have any published lessons.</p>
        </div>
      ) : (
        <div className="student-learning-map__workspace">
          <section className="student-learning-map__canvas-section">
            <div className="student-learning-map__canvas-heading">
              <h2>Learning map</h2>
              <p>Select a lesson to see its details.</p>
            </div>

            <LearningTreeCanvas
              branches={mapData.branches}
              nodes={mapData.nodes}
              connections={mapData.connections}
              selectedNodeId={selectedNodeId}
              readOnly
              lessonStatuses={mapData.lessonStatuses}
              onSelectLesson={setSelectedNodeId}
            />
          </section>

          <section className="student-learning-map__lesson-panel">
            {selectedNode ? (
              <>
                <div className="student-learning-map__lesson-panel-top">
                  {selectedStatus && (
                    <span
                      className={`student-learning-map__status student-learning-map__status--${selectedStatus.replace('_', '-')}`}
                    >
                      {STATUS_LABELS[selectedStatus]}
                    </span>
                  )}
                </div>

                <h2>{selectedNode.lesson.title}</h2>

                {selectedNode.lesson.description && (
                  <p>{selectedNode.lesson.description}</p>
                )}

                <div className="student-learning-map__lesson-meta">
                  {selectedNode.lesson.estimatedMinutes > 0 && (
                    <span>
                      {selectedNode.lesson.estimatedMinutes} min
                    </span>
                  )}
                </div>

                {selectedStatus === 'locked' ? (
                <p className="student-learning-map__locked-message">
                    Complete the required previous lesson to unlock this one.
                </p>
                ) : (
                <button
                    type="button"
                    className="student-learning-map__lesson-button"
                    onClick={() =>
                    navigate(`/learn/${parsedTopicId}/lesson/${selectedNode.lessonId}`)
                    }
                >
                    {selectedStatus === 'completed'
                    ? 'Review lesson'
                    : selectedStatus === 'in_progress'
                        ? 'Continue lesson'
                        : 'Start lesson'}
                    →
                </button>
                )}
              </>
            ) : (
              <div className="student-learning-map__lesson-placeholder">
                <h2>Choose a lesson</h2>
                <p>
                  Select a lesson on the learning map to view its
                  description and progress.
                </p>
              </div>
            )}
          </section>
        </div>
      )}
    </main>
  )
}