
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import {
  getAdminTopics,
  getAdminLearningMap,
  getUnplacedLessons,
} from '../../services/learningMapService'

import type {
  LearningTopic,
  LearningBranch,
  LearningNode,
  LearningMapLesson,
  LearningConnection,
} from '../../services/learningMapService'

import LearningTreeCanvas from '../../components/admin/learning-tree/LearningTreeCanvas'

import '../../styles/LearningTreeEditor.css'

type TreeSnapshot = {
  branches: LearningBranch[]
  nodes: LearningNode[]
  connections: LearningConnection[]
  unplacedLessons: LearningMapLesson[]
}

type MoveDirection = 'left' | 'right'

// Rebuild sequence connections from the current lesson order.
// Keep branch-entry connections separately.
function rebuildSequenceConnections(
  nodes: LearningNode[],
  connections: LearningConnection[],
): LearningConnection[] {
  const branchEntryConnections = connections.filter(
    connection => connection.connectionType === 'branch_entry',
  )

  let nextConnectionId =
    Math.min(0, ...connections.map(connection => connection.id)) - 1

  const sequenceConnections: LearningConnection[] = []

  const branchIds = [...new Set(nodes.map(node => node.branchId))]

  for (const branchId of branchIds) {
    const branchNodes = nodes
      .filter(node => node.branchId === branchId)
      .sort((a, b) => a.position - b.position)

    for (let index = 0; index < branchNodes.length - 1; index++) {
      sequenceConnections.push({
        id: nextConnectionId--,
        fromNodeId: branchNodes[index].id,
        toNodeId: branchNodes[index + 1].id,
        connectionType: 'sequence',
      })
    }
  }

  return [...branchEntryConnections, ...sequenceConnections]
}

export default function LearningTreeEditor() {
  const { topicId } = useParams<{ topicId: string }>()
  const navigate = useNavigate()

  const [topic, setTopic] = useState<LearningTopic | null>(null)
  const [branches, setBranches] = useState<LearningBranch[]>([])
  const [nodes, setNodes] = useState<LearningNode[]>([])
  const [connections, setConnections] = useState<LearningConnection[]>([])
  const [unplacedLessons, setUnplacedLessons] = useState<LearningMapLesson[]>([])

  const [selectedNodeId, setSelectedNodeId] = useState<number | null>(null)
  const [pickerBranchId, setPickerBranchId] = useState<number | null>(null)
  const [canvasKey, setCanvasKey] = useState(0)
  const [pendingSubBranchSourceId, setPendingSubBranchSourceId] =
    useState<number | null>(null)

  const initialTreeRef = useRef<TreeSnapshot | null>(null)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    async function loadEditor() {
      if (!topicId || !Number.isInteger(Number(topicId))) {
        setError('Invalid topic ID.')
        setLoading(false)
        return
      }

      try {
        setLoading(true)
        setError('')

        const id = Number(topicId)

        const topics = await getAdminTopics()
        const selectedTopic = topics.find(item => item.id === id)

        if (!selectedTopic) {
          throw new Error('Topic not found.')
        }

        const [map, unplaced] = await Promise.all([
          getAdminLearningMap(id),
          getUnplacedLessons(id),
        ])

        if (cancelled) return

        const snapshot: TreeSnapshot = {
          branches: structuredClone(map.branches),
          nodes: structuredClone(map.nodes),
          connections: structuredClone(map.connections),
          unplacedLessons: structuredClone(unplaced),
        }

        initialTreeRef.current = snapshot

        setTopic(selectedTopic)
        setBranches(structuredClone(snapshot.branches))
        setNodes(structuredClone(snapshot.nodes))
        setConnections(structuredClone(snapshot.connections))
        setUnplacedLessons(structuredClone(snapshot.unplacedLessons))

        setSelectedNodeId(null)
        setPickerBranchId(null)
        setPendingSubBranchSourceId(null)
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Failed to load the learning tree.',
          )
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    loadEditor()

    return () => {
      cancelled = true
    }
  }, [topicId])

  function closePicker() {
    setPickerBranchId(null)
    setPendingSubBranchSourceId(null)
  }

  function handleSelectLesson(nodeId: number) {
    setSelectedNodeId(nodeId)
    closePicker()
  }

  // Open the picker for an existing branch.
  function handleAddLesson(branchId: number) {
    const branch = branches.find(item => item.id === branchId)

    if (!branch || branch.archivedAt || topic?.archivedAt) return

    setSelectedNodeId(null)
    setPendingSubBranchSourceId(null)
    setPickerBranchId(branchId)
  }

  // Open the picker to create an optional branch from a main-path lesson.
  function handleAddSubBranch(sourceNodeId: number) {
    const sourceNode = nodes.find(node => node.id === sourceNodeId)

    if (!sourceNode || topic?.archivedAt) return

    const sourceBranch = branches.find(
      branch => branch.id === sourceNode.branchId,
    )

    if (
      !sourceBranch ||
      sourceBranch.branchType !== 'main' ||
      sourceBranch.archivedAt
    ) {
      return
    }

    setSelectedNodeId(sourceNodeId)
    setPickerBranchId(null)
    setPendingSubBranchSourceId(sourceNodeId)
  }

  // Move a lesson one position left or right within its own branch.
  function handleMoveLesson(
    nodeId: number,
    direction: MoveDirection,
  ) {
    if (topic?.archivedAt) return

    const selectedNode = nodes.find(node => node.id === nodeId)

    if (!selectedNode) return

    const branchNodes = nodes
      .filter(node => node.branchId === selectedNode.branchId)
      .sort((a, b) => a.position - b.position)

    const currentIndex = branchNodes.findIndex(
      node => node.id === nodeId,
    )

    const targetIndex =
      direction === 'left' ? currentIndex - 1 : currentIndex + 1

    if (targetIndex < 0 || targetIndex >= branchNodes.length) return

    const targetNode = branchNodes[targetIndex]

    const nextNodes = nodes.map(node => {
      if (node.id === selectedNode.id) {
        return { ...node, position: targetNode.position }
      }

      if (node.id === targetNode.id) {
        return { ...node, position: selectedNode.position }
      }

      return node
    })

    setNodes(nextNodes)
    setConnections(current =>
      rebuildSequenceConnections(nextNodes, current),
    )
  }

  // Return a lesson to the library without writing to the database.
  function handleRemoveLesson(nodeId: number) {
    if (topic?.archivedAt) return

    const node = nodes.find(item => item.id === nodeId)

    if (!node) return

    const branch = branches.find(
      item => item.id === node.branchId,
    )

    if (!branch) return

    // Safety rule: a main lesson with an attached optional branch
    // cannot be removed.
    if (branch.branchType === 'main') {
      const hasAttachedOptionalBranch = connections.some(connection => {
        if (connection.connectionType !== 'branch_entry') return false

        if (connection.fromNodeId !== nodeId) return false

        const entryNode = nodes.find(
          item => item.id === connection.toNodeId,
        )

        return entryNode !== undefined
      })

      if (hasAttachedOptionalBranch) return
    }

    const remainingBranchNodes = nodes
      .filter(
        item =>
          item.branchId === node.branchId &&
          item.id !== nodeId,
      )
      .sort((a, b) => a.position - b.position)

    const nextNodes = nodes
      .filter(item => item.id !== nodeId)
      .map(item => {
        if (item.branchId !== node.branchId) return item

        const newPosition = remainingBranchNodes.findIndex(
          remaining => remaining.id === item.id,
        ) + 1

        return { ...item, position: newPosition }
      })

    let nextBranches = branches
    let nextConnections = connections.filter(
      connection =>
        connection.fromNodeId !== nodeId &&
        connection.toNodeId !== nodeId,
    )

    if (branch.branchType === 'optional') {
      if (remainingBranchNodes.length === 0) {
        // The optional branch is now empty.
        // Remove the empty branch and its entry connection.
        nextBranches = branches.filter(
          item => item.id !== branch.id,
        )

        nextConnections = nextConnections.filter(connection => {
          if (connection.connectionType !== 'branch_entry') {
            return true
          }

          return !remainingBranchNodes.some(
            remaining => remaining.id === connection.toNodeId,
          ) && !nodes.some(
            oldNode =>
              oldNode.id === connection.toNodeId &&
              oldNode.branchId === branch.id,
          )
        })
      } else {
        // If the first lesson was removed, point the branch-entry
        // connection to the new first lesson.
        const oldEntry = connections.find(
          connection =>
            connection.connectionType === 'branch_entry' &&
            connection.toNodeId === nodeId,
        )

        if (oldEntry) {
          nextConnections = nextConnections.filter(
            connection => connection.id !== oldEntry.id,
          )

          nextConnections.push({
            ...oldEntry,
            toNodeId: remainingBranchNodes[0].id,
          })
        }
      }
    }

    nextConnections = rebuildSequenceConnections(
      nextNodes,
      nextConnections,
    )

    setNodes(nextNodes)
    setBranches(nextBranches)
    setConnections(nextConnections)

    setUnplacedLessons(current => [
      ...current,
      node.lesson,
    ].sort((a, b) => a.title.localeCompare(b.title)))

    setSelectedNodeId(null)
  }

  // Clicking a lesson in the open picker places it locally.
  function handlePlaceLesson(lessonId: number) {
    const lesson = unplacedLessons.find(item => item.id === lessonId)

    if (!lesson || !topic || topic.archivedAt) return

    const newNodeId =
      Math.min(0, ...nodes.map(node => node.id)) - 1

    // Create an optional branch and place its first lesson together.
    if (pendingSubBranchSourceId !== null) {
      const sourceNode = nodes.find(
        node => node.id === pendingSubBranchSourceId,
      )

      if (!sourceNode) return

      const sourceBranch = branches.find(
        branch => branch.id === sourceNode.branchId,
      )

      if (!sourceBranch || sourceBranch.branchType !== 'main') return

      const newBranchId =
        Math.min(0, ...branches.map(branch => branch.id)) - 1

      const newConnectionId =
        Math.min(0, ...connections.map(connection => connection.id)) - 1

      let branchNumber = 1
      let branchName = `Optional Path ${branchNumber}`

      while (branches.some(branch => branch.name === branchName)) {
        branchNumber += 1
        branchName = `Optional Path ${branchNumber}`
      }

      const newBranch: LearningBranch = {
        id: newBranchId,
        topicId: topic.id,
        name: branchName,
        branchType: 'optional',
        archivedAt: null,
      }

      const newNode: LearningNode = {
        id: newNodeId,
        branchId: newBranchId,
        lessonId: lesson.id,
        position: 1,
        x: null,
        y: null,
        lesson,
      }

      const newConnection: LearningConnection = {
        id: newConnectionId,
        fromNodeId: sourceNode.id,
        toNodeId: newNodeId,
        connectionType: 'branch_entry',
      }

      setBranches(current => [...current, newBranch])
      setNodes(current => [...current, newNode])
      setConnections(current => [...current, newConnection])

      setUnplacedLessons(current =>
        current.filter(item => item.id !== lessonId),
      )

      setSelectedNodeId(newNodeId)
      closePicker()
      return
    }

    // Add a lesson to the end of the selected existing branch.
    if (pickerBranchId === null) return

    const targetBranch = branches.find(
      branch => branch.id === pickerBranchId,
    )

    if (!targetBranch || targetBranch.archivedAt) return

    const branchNodes = nodes
      .filter(node => node.branchId === pickerBranchId)
      .sort((a, b) => a.position - b.position)

    const lastNode = branchNodes[branchNodes.length - 1]

    const newNode: LearningNode = {
      id: newNodeId,
      branchId: pickerBranchId,
      lessonId: lesson.id,
      position: lastNode ? lastNode.position + 1 : 1,
      x: null,
      y: null,
      lesson,
    }

    setNodes(current => [...current, newNode])

    if (lastNode) {
      const newConnectionId =
        Math.min(0, ...connections.map(connection => connection.id)) - 1

      const newConnection: LearningConnection = {
        id: newConnectionId,
        fromNodeId: lastNode.id,
        toNodeId: newNodeId,
        connectionType: 'sequence',
      }

      setConnections(current => [...current, newConnection])
    }

    setUnplacedLessons(current =>
      current.filter(item => item.id !== lessonId),
    )

    setSelectedNodeId(newNodeId)
    closePicker()
  }

  // Discard all local changes and restore the original loaded tree.
  function handleReset() {
    const snapshot = initialTreeRef.current

    if (!snapshot || topic?.archivedAt) return

    const confirmed = window.confirm(
      'Discard all unsaved changes and restore the original learning tree?',
    )

    if (!confirmed) return

    setBranches(structuredClone(snapshot.branches))
    setNodes(structuredClone(snapshot.nodes))
    setConnections(structuredClone(snapshot.connections))
    setUnplacedLessons(structuredClone(snapshot.unplacedLessons))

    setSelectedNodeId(null)
    closePicker()
    setCanvasKey(current => current + 1)
  }

  if (loading) {
    return (
      <div className="learning-tree-page">
        <p>Loading learning tree...</p>
      </div>
    )
  }

  if (error || !topic) {
    return (
      <div className="learning-tree-page">
        <button
          className="learning-tree-back"
          onClick={() => navigate('/admin/learning/topics')}
        >
          ← Back to Topics
        </button>

        <p className="learning-tree-error">
          {error || 'Topic not found.'}
        </p>
      </div>
    )
  }

  const isArchived = Boolean(topic.archivedAt)

  const isPickerOpen =
    pickerBranchId !== null || pendingSubBranchSourceId !== null

  const pickerTargetName =
    pendingSubBranchSourceId !== null
      ? 'the new optional branch'
      : branches.find(branch => branch.id === pickerBranchId)?.name

  return (
    <div className="learning-tree-page">
      <header className="learning-tree-header">
        <div>
          <button
            className="learning-tree-back"
            onClick={() => navigate('/admin/learning/topics')}
          >
            ← Back to Topics
          </button>

          <h1>{topic.title}</h1>

          <p>
            Manage the lessons and branches in this topic's learning tree.
          </p>
        </div>

        {isArchived && (
          <span className="learning-tree-archived">
            Archived — View only
          </span>
        )}
      </header>

      <div className="learning-tree-workspace">
        <section className="learning-tree-workspace__main">
          <div className="learning-tree-workspace__heading">
            <div>
              <h2>Learning Tree</h2>
              <p>
                {isPickerOpen
                  ? `Choose a lesson to place in ${pickerTargetName}.`
                  : 'Select a lesson to view its actions, or use + to add a lesson.'}
              </p>
            </div>

            <div className="learning-tree-workspace__actions">
              <span>{nodes.length} placed lessons</span>

              {!isArchived && (
                <button
                  type="button"
                  className="learning-tree-reset"
                  onClick={handleReset}
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          {branches.length === 0 ? (
            <p className="learning-tree-empty">
              This topic has no branches yet.
            </p>
          ) : (
            <LearningTreeCanvas
              key={canvasKey}
              branches={branches}
              nodes={nodes}
              connections={connections}
              selectedNodeId={selectedNodeId}
              readOnly={isArchived}
              onSelectLesson={handleSelectLesson}
              onAddLesson={handleAddLesson}
              onAddSubBranch={handleAddSubBranch}
              onMoveLesson={handleMoveLesson}
              onRemoveLesson={handleRemoveLesson}
            />
          )}
        </section>

        <aside className="learning-tree-library">
          <div className="learning-tree-library__header">
            <div>
              <h2>{isPickerOpen ? 'Choose a Lesson' : 'Unplaced Lessons'}</h2>
              <p>
                {isPickerOpen
                  ? `Choose one lesson for ${pickerTargetName}.`
                  : 'Published lessons that are not on the map yet.'}
              </p>
            </div>

            <span>{unplacedLessons.length}</span>
          </div>

          {isPickerOpen && (
            <div className="learning-tree-library__picker-actions">
              <p>Click a lesson to place it immediately.</p>

              <button
                type="button"
                onClick={closePicker}
                className="learning-tree-library__cancel"
              >
                Cancel
              </button>
            </div>
          )}

          {unplacedLessons.length === 0 ? (
            <p className="learning-tree-empty">
              All published lessons in this topic have an active placement.
            </p>
          ) : (
            <div className="learning-tree-library__list">
              {unplacedLessons.map(lesson => (
                <div
                  key={lesson.id}
                  className="learning-tree-library__lesson-card"
                >
                  <div className="learning-tree-library__lesson-top">
                    <div className="learning-tree-library__lesson-info">
                      <span className="learning-tree-library__lesson-title">
                        {lesson.title}
                      </span>

                      <span className="learning-tree-library__lesson-meta">
                        {lesson.estimatedMinutes > 0
                          ? `${lesson.estimatedMinutes} min`
                          : 'Lesson'}
                      </span>
                    </div>

                    {isPickerOpen && (
                      <span className="learning-tree-library__lesson-icon">
                        +
                      </span>
                    )}
                  </div>

                  {isPickerOpen && (
                    <button
                      type="button"
                      className="learning-tree-library__place"
                      onClick={() => handlePlaceLesson(lesson.id)}
                    >
                      <span>+ Add to learning tree</span>
                      <span aria-hidden="true">→</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}
