
import { useMemo, useRef, useState } from 'react'

import type {
  LearningBranch,
  LearningConnection,
  LearningNode,
} from '../../../services/learningMapService'

import LearningBranchComponent from './LearningBranch'
import LessonActionMenu from './LessonActionMenu'

type LearningTreeCanvasProps = {
  branches: LearningBranch[]
  nodes: LearningNode[]
  connections: LearningConnection[]
  selectedNodeId: number | null
  readOnly?: boolean
  onSelectLesson: (nodeId: number) => void
  onAddLesson?: (branchId: number) => void
  onAddSubBranch?: (sourceNodeId: number) => void
}

type BranchLayout = {
  branch: LearningBranch
  left: number
  top: number
  sourceNode: LearningNode | null
}

type LessonMenuState = {
  nodeId: number
  branchType: 'main' | 'optional'
  top: number
  left: number
}

const CARD_STEP = 310
const START_X = 100
const MAIN_Y = 420
const BRANCH_GAP_Y = 230
const CARD_CENTER_Y = 85

export default function LearningTreeCanvas({
  branches,
  nodes,
  connections,
  selectedNodeId,
  readOnly = false,
  onSelectLesson,
  onAddLesson,
  onAddSubBranch,
}: LearningTreeCanvasProps) {
  const viewportRef = useRef<HTMLDivElement>(null)

  const [scale, setScale] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [isPanning, setIsPanning] = useState(false)
  const [lessonMenu, setLessonMenu] =
    useState<LessonMenuState | null>(null)

  const panStart = useRef({
    x: 0,
    y: 0,
    offsetX: 0,
    offsetY: 0,
  })

  const layout = useMemo(() => {
    const nodeMap = new Map(nodes.map(node => [node.id, node]))

    const mainBranch = branches.find(
      branch => branch.branchType === 'main'
    )

    const layouts: BranchLayout[] = []

    if (mainBranch) {
      layouts.push({
        branch: mainBranch,
        left: START_X,
        top: MAIN_Y,
        sourceNode: null,
      })
    }

    const optionalBranches = branches.filter(
      branch => branch.branchType === 'optional'
    )

    const assigned = new Set<number>()
    const laneCounts = new Map<string, number>()

    for (let pass = 0; pass < optionalBranches.length + 1; pass++) {
      for (const branch of optionalBranches) {
        if (assigned.has(branch.id)) continue

        const firstNode = nodes
          .filter(node => node.branchId === branch.id)
          .sort((a, b) => a.position - b.position)[0]

        if (!firstNode) {
          const emptyIndex = layouts.filter(
            item => item.branch.branchType === 'optional'
          ).length

          layouts.push({
            branch,
            left: START_X,
            top: MAIN_Y + BRANCH_GAP_Y * (emptyIndex + 1),
            sourceNode: null,
          })

          assigned.add(branch.id)
          continue
        }

        const entryConnection = connections.find(
          connection =>
            connection.toNodeId === firstNode.id &&
            connection.connectionType === 'branch_entry'
        )

        if (!entryConnection) continue

        const sourceNode = nodeMap.get(entryConnection.fromNodeId)

        if (!sourceNode) continue

        const sourceLayout = layouts.find(
          item => item.branch.id === sourceNode.branchId
        )

        if (!sourceLayout) continue

        const sourceX =
          sourceLayout.left +
          (sourceNode.position - 1) * CARD_STEP

        const laneKey = `${sourceNode.branchId}-${sourceNode.position}`
        const laneIndex = laneCounts.get(laneKey) ?? 0

        laneCounts.set(laneKey, laneIndex + 1)

        const direction = laneIndex % 2 === 0 ? -1 : 1
        const distance = Math.floor(laneIndex / 2) + 1

        layouts.push({
          branch,
          left: sourceX,
          top:
            sourceLayout.top +
            direction * BRANCH_GAP_Y * distance,
          sourceNode,
        })

        assigned.add(branch.id)
      }
    }

    for (const branch of optionalBranches) {
      if (assigned.has(branch.id)) continue

      const index = layouts.filter(
        item => item.branch.branchType === 'optional'
      ).length

      layouts.push({
        branch,
        left: START_X,
        top: MAIN_Y + BRANCH_GAP_Y * (index + 1),
        sourceNode: null,
      })

      assigned.add(branch.id)
    }

    const maxRight = Math.max(
      1200,
      ...layouts.map(item => {
        const count = nodes.filter(
          node => node.branchId === item.branch.id
        ).length

        return item.left + Math.max(count, 1) * CARD_STEP + 150
      })
    )

    const minTop = Math.min(
      80,
      ...layouts.map(item => item.top - 40)
    )

    const maxBottom = Math.max(
      MAIN_Y + 350,
      ...layouts.map(item => item.top + 250)
    )

    return {
      branches: layouts,
      width: maxRight,
      height: maxBottom - minTop + 100,
      minTop,
    }
  }, [branches, nodes, connections])

  const getNodeCenter = (node: LearningNode) => {
    const branchLayout = layout.branches.find(
      item => item.branch.id === node.branchId
    )

    if (!branchLayout) return null

    return {
      x:
        branchLayout.left +
        (node.position - 1) * CARD_STEP +
        120,
      y: branchLayout.top + CARD_CENTER_Y,
    }
  }

  const getBranchEntryLines = () => {
    return connections
      .filter(
        connection =>
          connection.connectionType === 'branch_entry'
      )
      .map(connection => {
        const fromNode = nodes.find(
          node => node.id === connection.fromNodeId
        )

        const toNode = nodes.find(
          node => node.id === connection.toNodeId
        )

        if (!fromNode || !toNode) return null

        const from = getNodeCenter(fromNode)
        const to = getNodeCenter(toNode)

        if (!from || !to) return null

        return {
          id: connection.id,
          from,
          to,
        }
      })
      .filter(
        (line): line is {
          id: number
          from: { x: number; y: number }
          to: { x: number; y: number }
        } => line !== null
      )
  }

  const branchEntryLines = getBranchEntryLines()

  function handleSelectLesson(
    nodeId: number,
    element: HTMLButtonElement
  ) {
    onSelectLesson(nodeId)

    if (readOnly) {
      setLessonMenu(null)
      return
    }

    const node = nodes.find(item => item.id === nodeId)

    if (!node) return

    const branch = branches.find(
      item => item.id === node.branchId
    )

    if (!branch || branch.archivedAt) {
      setLessonMenu(null)
      return
    }

    const rect = element.getBoundingClientRect()
    const menuWidth = 230
    const menuHeight = 130

    const left = Math.max(
      8,
      Math.min(rect.left, window.innerWidth - menuWidth - 8)
    )

    const top =
      rect.bottom + menuHeight + 8 > window.innerHeight
        ? Math.max(8, rect.top - menuHeight - 8)
        : rect.bottom + 8

    setLessonMenu({
      nodeId,
      branchType: branch.branchType,
      top,
      left,
    })
  }

  const handleAddSubBranch = () => {
    if (!lessonMenu) return

    onAddSubBranch?.(lessonMenu.nodeId)
    setLessonMenu(null)
  }

  const zoomIn = () => {
    setScale(current => Math.min(2, current + 0.15))
  }

  const zoomOut = () => {
    setScale(current => Math.max(0.4, current - 0.15))
  }

  const fitToScreen = () => {
    const viewport = viewportRef.current

    if (!viewport) return

    const availableWidth = viewport.clientWidth - 80
    const availableHeight = viewport.clientHeight - 80

    const nextScale = Math.min(
      availableWidth / layout.width,
      availableHeight / layout.height,
      1
    )

    setScale(Math.max(0.4, nextScale))
    setOffset({ x: 20, y: 20 })
    setLessonMenu(null)
  }

  const handleWheel = (
    event: React.WheelEvent<HTMLDivElement>
  ) => {
    event.preventDefault()

    setScale(current => {
      const next = current - event.deltaY * 0.001
      return Math.min(2, Math.max(0.4, next))
    })
  }

  const handlePointerDown = (
    event: React.PointerEvent<HTMLDivElement>
  ) => {
    const target = event.target as HTMLElement

    if (
      target.closest('button') ||
      target.closest('.learning-branch')
    ) {
      return
    }

    setLessonMenu(null)

    event.currentTarget.setPointerCapture(event.pointerId)

    panStart.current = {
      x: event.clientX,
      y: event.clientY,
      offsetX: offset.x,
      offsetY: offset.y,
    }

    setIsPanning(true)
  }

  const handlePointerMove = (
    event: React.PointerEvent<HTMLDivElement>
  ) => {
    if (!isPanning) return

    setOffset({
      x:
        panStart.current.offsetX +
        (event.clientX - panStart.current.x),
      y:
        panStart.current.offsetY +
        (event.clientY - panStart.current.y),
    })
  }

  const stopPanning = () => {
    setIsPanning(false)
  }

  return (
    <div className="learning-tree-canvas">
      <div className="learning-tree-canvas__toolbar">
        <div className="learning-tree-canvas__zoom">
          <button
            type="button"
            onClick={zoomOut}
            aria-label="Zoom out"
          >
            −
          </button>

          <span>{Math.round(scale * 100)}%</span>

          <button
            type="button"
            onClick={zoomIn}
            aria-label="Zoom in"
          >
            +
          </button>
        </div>

        <button
          type="button"
          className="learning-tree-canvas__fit"
          onClick={fitToScreen}
        >
          Fit to screen
        </button>
      </div>

      <div
        ref={viewportRef}
        className={[
          'learning-tree-canvas__viewport',
          isPanning ? 'is-panning' : '',
        ].join(' ')}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={stopPanning}
        onPointerCancel={stopPanning}
      >
        <div
          className="learning-tree-canvas__world"
          style={{
            width: layout.width,
            height: layout.height,
            transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
          }}
        >
          <svg
            className="learning-tree-canvas__connections"
            width={layout.width}
            height={layout.height}
            aria-hidden="true"
          >
            <defs>
              <marker
                id="learning-tree-arrow"
                markerWidth="8"
                markerHeight="8"
                refX="6"
                refY="3"
                orient="auto"
              >
                <path
                  d="M0,0 L0,6 L6,3 z"
                  fill="#8FA995"
                />
              </marker>
            </defs>

            {branchEntryLines.map(line => (
              <path
                key={line.id}
                d={[
                  `M ${line.from.x} ${line.from.y - layout.minTop}`,
                  `C ${line.from.x + 60} ${line.from.y - layout.minTop},`,
                  `${line.to.x - 60} ${line.to.y - layout.minTop},`,
                  `${line.to.x} ${line.to.y - layout.minTop}`,
                ].join(' ')}
                fill="none"
                stroke="#8FA995"
                strokeWidth="3"
                strokeDasharray="7 5"
                markerEnd="url(#learning-tree-arrow)"
              />
            ))}
          </svg>

          <div
            className="learning-tree-canvas__branches"
            style={{
              transform: `translateY(${-layout.minTop}px)`,
            }}
          >
            {layout.branches.map(item => (
              <div
                key={item.branch.id}
                className="learning-tree-canvas__branch"
                style={{
                  left: item.left,
                  top: item.top,
                }}
              >
                <LearningBranchComponent
                  branch={item.branch}
                  nodes={nodes}
                  selectedNodeId={selectedNodeId}
                  readOnly={readOnly}
                  onSelectLesson={handleSelectLesson}
                  onAddLesson={onAddLesson}
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      {lessonMenu && !readOnly && (
        <LessonActionMenu
          branchType={lessonMenu.branchType}
          top={lessonMenu.top}
          left={lessonMenu.left}
          onAddSubBranch={handleAddSubBranch}
          onClose={() => setLessonMenu(null)}
        />
      )}
    </div>
  )
}
