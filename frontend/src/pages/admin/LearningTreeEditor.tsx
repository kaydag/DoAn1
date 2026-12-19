
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import {
  getAdminTopics,
  getAdminLearningMap,
  getUnplacedLessons,
  saveLearningTree,
} from '../../services/learningMapService'

import type {
  LearningTopic,
  LearningBranch,
  LearningNode,
  LearningMapLesson,
  LearningConnection,
  SaveLearningTreePayload,
} from '../../services/learningMapService'

import LearningTreeCanvas from '../../components/admin/learning-tree/LearningTreeCanvas'

import '../../styles/LearningTreeEditor.css'

type TreeSnapshot = {
  branches: LearningBranch[]
  nodes: LearningNode[]
  connections: LearningConnection[]
  unplacedLessons: LearningMapLesson[]
  archivedBranchIds: number[]
}

type MoveDirection = 'left' | 'right'

function createSnapshot(
  branches: LearningBranch[],
  nodes: LearningNode[],
  connections: LearningConnection[],
  unplacedLessons: LearningMapLesson[],
  archivedBranchIds: number[],
): TreeSnapshot {
  return structuredClone({
    branches,
    nodes,
    connections,
    unplacedLessons,
    archivedBranchIds,
  })
}

// Rebuild sequence connections from the current lesson order.
// Branch-entry connections are preserved separately.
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

  // Existing optional branches that become empty are archived on Save.
  const [archivedBranchIds, setArchivedBranchIds] = useState<number[]>([])

  const [selectedNodeId, setSelectedNodeId] = useState<number | null>(null)
  const [pickerBranchId, setPickerBranchId] = useState<number | null>(null)
  const [canvasKey, setCanvasKey] = useState(0)
  const [pendingSubBranchSourceId, setPendingSubBranchSourceId] =
    useState<number | null>(null)

  const initialTreeRef = useRef<TreeSnapshot | null>(null)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [saveMessage, setSaveMessage] = useState('')

  async function fetchEditorData(id: number) {
    const topics = await getAdminTopics()
    const selectedTopic = topics.find(item => item.id === id)

    if (!selectedTopic) {
      throw new Error('Topic not found.')
    }

    const [map, unplaced] = await Promise.all([
      getAdminLearningMap(id),
      getUnplacedLessons(id),
    ])

    const snapshot = createSnapshot(
      map.branches,
      map.nodes,
      map.connections,
      unplaced,
      [],
    )

    return {
      topic: selectedTopic,
      snapshot,
    }
  }

  function applySnapshot(
    selectedTopic: LearningTopic,
    snapshot: TreeSnapshot,
  ) {
    const nextSnapshot = structuredClone(snapshot)

    setTopic(selectedTopic)
    setBranches(nextSnapshot.branches)
    setNodes(nextSnapshot.nodes)
    setConnections(nextSnapshot.connections)
    setUnplacedLessons(nextSnapshot.unplacedLessons)
    setArchivedBranchIds(nextSnapshot.archivedBranchIds)

    initialTreeRef.current = structuredClone(nextSnapshot)

    setSelectedNodeId(null)
    setPickerBranchId(null)
    setPendingSubBranchSourceId(null)
    setCanvasKey(current => current + 1)
  }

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

        const result = await fetchEditorData(Number(topicId))

        if (cancelled) return

        applySnapshot(result.topic, result.snapshot)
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

  // Compare the current draft against the last loaded or saved snapshot.
  const initialSnapshot = initialTreeRef.current

  const currentSnapshot = createSnapshot(
    branches,
    nodes,
    connections,
    unplacedLessons,
    archivedBranchIds,
  )

  const hasUnsavedChanges =
    initialSnapshot !== null &&
    JSON.stringify(currentSnapshot) !== JSON.stringify(initialSnapshot)

  // Open the picker for an existing branch.
  function handleAddLesson(branchId: number) {
    if (saving) return

    const branch = branches.find(item => item.id === branchId)

    if (
      !branch ||
      branch.archivedAt ||
      archivedBranchIds.includes(branch.id) ||
      topic?.archivedAt
    ) {
      return
    }

    setSelectedNodeId(null)
    setPendingSubBranchSourceId(null)
    setPickerBranchId(branchId)
  }

  // Open the picker to create an optional branch from a main-path lesson.
  function handleAddSubBranch(sourceNodeId: number) {
    if (saving) return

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
    if (topic?.archivedAt || saving) return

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
    if (topic?.archivedAt || saving) return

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

    const oldBranchNodeIds = nodes
      .filter(item => item.branchId === branch.id)
      .map(item => item.id)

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
        // Remove all branch-entry connections pointing into this branch.
        nextConnections = nextConnections.filter(connection => {
          if (connection.connectionType !== 'branch_entry') {
            return true
          }

          return !oldBranchNodeIds.includes(connection.toNodeId)
        })

        if (branch.id < 0) {
          // This branch has never been saved. Remove it from the draft.
          nextBranches = branches.filter(
            item => item.id !== branch.id,
          )

          setArchivedBranchIds(current =>
            current.filter(id => id !== branch.id),
          )
        } else {
          // Existing branches are retained and archived when Save is pressed.
          setArchivedBranchIds(current =>
            current.includes(branch.id)
              ? current
              : [...current, branch.id],
          )
        }
      } else {
        // If the first lesson was removed, redirect branch entry
        // to the new first lesson.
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
      ...current.filter(item => item.id !== node.lessonId),
      node.lesson,
    ].sort((a, b) => a.title.localeCompare(b.title)))

    setSelectedNodeId(null)
  }

  // Clicking a lesson in the open picker places it locally.
  function handlePlaceLesson(lessonId: number) {
    if (saving) return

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

    if (
      !targetBranch ||
      targetBranch.archivedAt ||
      archivedBranchIds.includes(targetBranch.id)
    ) {
      return
    }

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

  // Discard all local changes and restore the last saved snapshot.
  function handleDiscard() {
    const snapshot = initialTreeRef.current

    if (!snapshot || topic?.archivedAt || saving) return

    const confirmed = window.confirm(
      'Discard all unsaved changes and restore the last saved learning tree?',
    )

    if (!confirmed) return

    setBranches(structuredClone(snapshot.branches))
    setNodes(structuredClone(snapshot.nodes))
    setConnections(structuredClone(snapshot.connections))
    setUnplacedLessons(structuredClone(snapshot.unplacedLessons))
    setArchivedBranchIds(structuredClone(snapshot.archivedBranchIds))

    setSelectedNodeId(null)
    closePicker()
    setSaveMessage('')
    setCanvasKey(current => current + 1)
  }

  function buildSavePayload(): SaveLearningTreePayload | null {
    if (!topic) return null

    const payloadBranches = branches.map(branch => {
      const isDraftArchived =
        branch.archivedAt !== null ||
        archivedBranchIds.includes(branch.id)

      const branchNodes = isDraftArchived
        ? []
        : nodes
            .filter(node => node.branchId === branch.id)
            .sort((a, b) => a.position - b.position)

      let entryFromLessonId: number | null = null

      if (
        branch.branchType === 'optional' &&
        !isDraftArchived &&
        branchNodes.length > 0
      ) {
        const firstNode = branchNodes[0]

        const entryConnection = connections.find(
          connection =>
            connection.connectionType === 'branch_entry' &&
            connection.toNodeId === firstNode.id,
        )

        if (entryConnection) {
          const sourceNode = nodes.find(
            node => node.id === entryConnection.fromNodeId,
          )

          entryFromLessonId = sourceNode?.lessonId ?? null
        }
      }

      return {
        id: branch.id > 0 ? branch.id : null,
        name: branch.name,
        branchType: branch.branchType,
        isArchived: isDraftArchived,
        entryFromLessonId,
        lessons: branchNodes.map((node, index) => ({
          lessonId: node.lessonId,
          position: index + 1,
          x: node.x,
          y: node.y,
        })),
      }
    })

    return {
      topicId: topic.id,
      expectedRevision: topic.treeRevision,
      branches: payloadBranches,
      deletedBranchIds: [],
    }
  }

  async function handleSave() {
    if (
      !topic ||
      topic.archivedAt ||
      saving ||
      !hasUnsavedChanges
    ) {
      return
    }

    const payload = buildSavePayload()

    if (!payload) return

    try {
      setSaving(true)
      setError('')
      setSaveMessage('')

      await saveLearningTree(payload)

      // The server assigns real IDs to new branches/nodes and rebuilds
      // connections. Reload so the local snapshot matches the database.
      try {
        const result = await fetchEditorData(topic.id)

        applySnapshot(result.topic, result.snapshot)
        setSaveMessage('Learning tree saved successfully.')
      } catch {
        // The database save succeeded, even if refreshing the editor failed.
        setSaveMessage(
          'Changes were saved, but the editor could not refresh. Please reload this page before making more changes.',
        )
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to save the learning tree.'

      if (
        message.includes('TREE_REVISION_CONFLICT') ||
        message.toLowerCase().includes('revision conflict')
      ) {
        setError(
          'Another admin has changed this learning tree since you loaded it. Your draft is preserved, but you must reload the page before saving again.',
        )
      } else {
        setError(message)
      }
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="learning-tree-page">
        <p>Loading learning tree...</p>
      </div>
    )
  }

  if (error && !topic) {
    return (
      <div className="learning-tree-page">
        <button
          className="learning-tree-back"
          onClick={() => navigate('/admin/learning/topics')}
        >
          ← Back to Topics
        </button>

        <p className="learning-tree-error">{error}</p>
      </div>
    )
  }

  if (!topic) {
    return (
      <div className="learning-tree-page">
        <p className="learning-tree-error">Topic not found.</p>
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

  // Keep draft-archived branches out of the canvas.
  const visibleBranches = branches.filter(
    branch =>
      !branch.archivedAt &&
      !archivedBranchIds.includes(branch.id),
  )

  const visibleBranchIds = new Set(
    visibleBranches.map(branch => branch.id),
  )

  const visibleNodes = nodes.filter(
    node => visibleBranchIds.has(node.branchId),
  )

  const visibleNodeIds = new Set(
    visibleNodes.map(node => node.id),
  )

  const visibleConnections = connections.filter(
    connection =>
      visibleNodeIds.has(connection.fromNodeId) &&
      visibleNodeIds.has(connection.toNodeId),
  )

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

      {error && (
        <p className="learning-tree-error" role="alert">
          {error}
        </p>
      )}

      {saveMessage && (
        <p role="status">
          {saveMessage}
        </p>
      )}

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
              <span>{visibleNodes.length} placed lessons</span>

              {!isArchived && (
                <>
                  <button
                    type="button"
                    className="learning-tree-reset"
                    onClick={handleDiscard}
                    disabled={!hasUnsavedChanges || saving}
                  >
                    Discard
                  </button>

                  <button
                    type="button"
                    className="learning-tree-reset"
                    onClick={handleSave}
                    disabled={!hasUnsavedChanges || saving}
                  >
                    {saving ? 'Saving...' : 'Save changes'}
                  </button>
                </>
              )}
            </div>
          </div>

          {visibleBranches.length === 0 ? (
            <p className="learning-tree-empty">
              This topic has no active branches yet.
            </p>
          ) : (
            <LearningTreeCanvas
              key={canvasKey}
              branches={visibleBranches}
              nodes={visibleNodes}
              connections={visibleConnections}
              selectedNodeId={selectedNodeId}
              readOnly={isArchived || saving}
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
                disabled={saving}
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
                      disabled={saving}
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
