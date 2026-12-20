
import { useEffect, useMemo, useRef, useState } from 'react'

import type {
  LearningBranch,
  LearningConnection,
  LearningNode,
} from '../../../services/learningMapService'

import type { StudentLessonStatus } from '../../../services/studentLearningMapService'

import LearningBranchComponent from './LearningBranch'
import LessonActionMenu from './LessonActionMenu'

type CardOffset = {
  x: number
  y: number
}

type CardOffsets = Record<number, CardOffset>

type BranchDragBounds = {
  minX: number
  minY: number
  maxRight: number
  maxBottom: number
  rangeX: number
  rangeY: number
}

type LearningTreeCanvasProps = {
  branches: LearningBranch[]
  nodes: LearningNode[]
  connections: LearningConnection[]
  selectedNodeId: number | null
  readOnly?: boolean
  lessonStatuses?: Record<number, StudentLessonStatus>
  onSelectLesson: (nodeId: number) => void
  onAddLesson?: (branchId: number) => void
  onAddSubBranch?: (sourceNodeId: number) => void
  onMoveLesson?: (nodeId: number, direction: 'left' | 'right') => void
  onRemoveLesson?: (nodeId: number) => void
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
  anchor: HTMLButtonElement
  top: number
  left: number
}

type ConnectionLine = {
  id: number
  connectionType: 'sequence' | 'branch_entry'
  from: { x: number; y: number }
  to: { x: number; y: number }
}

const CARD_WIDTH = 220
const CARD_HEIGHT = 88
const BRANCH_PADDING = 14
const BRANCH_HEADER_HEIGHT = 50
const CARD_STEP = 254
const ADD_BUTTON_WIDTH = 92
const ADD_BUTTON_GAP = 14

const START_X = 100
const MAIN_Y = 420
const BRANCH_GAP_Y = 330

const CARD_CENTER_X = BRANCH_PADDING + CARD_WIDTH / 2
const CARD_CENTER_Y =
  BRANCH_PADDING + BRANCH_HEADER_HEIGHT + CARD_HEIGHT / 2

const MENU_WIDTH = 210
const MENU_HEIGHT = 220
const MENU_GAP = 8
const VIEWPORT_MARGIN = 8

const ZERO_OFFSET: CardOffset = { x: 0, y: 0 }
const EMPTY_CARD_OFFSETS: CardOffsets = {}

function getBranchDragBounds(
  branchNodes: LearningNode[],
  cardOffsets: CardOffsets,
): BranchDragBounds {
  if (branchNodes.length === 0) {
    return {
      minX: 0,
      minY: 0,
      maxRight: 0,
      maxBottom: 0,
      rangeX: 0,
      rangeY: 0,
    }
  }

  const cardBounds = branchNodes.map(node => {
    const dragOffset = cardOffsets[node.id] ?? ZERO_OFFSET
    const baseX = (node.position - 1) * CARD_STEP

    return {
      left: baseX + dragOffset.x,
      right: baseX + dragOffset.x + CARD_WIDTH,
      top: dragOffset.y,
      bottom: dragOffset.y + CARD_HEIGHT,
    }
  })

  const minX = Math.min(...cardBounds.map(item => item.left))
  const minY = Math.min(...cardBounds.map(item => item.top))
  const maxRight = Math.max(...cardBounds.map(item => item.right))
  const maxBottom = Math.max(...cardBounds.map(item => item.bottom))

  return {
    minX,
    minY,
    maxRight,
    maxBottom,
    rangeX: maxRight - minX,
    rangeY: maxBottom - minY,
  }
}

export default function LearningTreeCanvas({
  branches,
  nodes,
  connections,
  selectedNodeId,
  readOnly = false,
  lessonStatuses,
  onSelectLesson,
  onAddLesson,
  onAddSubBranch,
  onMoveLesson,
  onRemoveLesson,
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

  // Read-only mode must never leave an admin menu open.
  useEffect(() => {
    if (readOnly) {
      setLessonMenu(null)
    }
  }, [readOnly])

  // Keep the menu attached to its selected card.
  useEffect(() => {
    if (!lessonMenu || readOnly) return

    const updateMenuPosition = () => {
      if (!lessonMenu.anchor.isConnected) {
        setLessonMenu(null)
        return
      }

      const rect = lessonMenu.anchor.getBoundingClientRect()

      let left = rect.right + MENU_GAP

      if (left + MENU_WIDTH > window.innerWidth - VIEWPORT_MARGIN) {
        left = rect.left - MENU_WIDTH - MENU_GAP
      }

      left = Math.max(
        VIEWPORT_MARGIN,
        Math.min(
          left,
          window.innerWidth - MENU_WIDTH - VIEWPORT_MARGIN,
        ),
      )

      const top = Math.max(
        VIEWPORT_MARGIN,
        Math.min(
          rect.top,
          window.innerHeight - MENU_HEIGHT - VIEWPORT_MARGIN,
        ),
      )

      setLessonMenu(current => {
        if (!current) return null

        if (current.top === top && current.left === left) {
          return current
        }

        return { ...current, top, left }
      })
    }

    updateMenuPosition()

    window.addEventListener('resize', updateMenuPosition)
    window.addEventListener('scroll', updateMenuPosition, true)

    return () => {
      window.removeEventListener('resize', updateMenuPosition)
      window.removeEventListener('scroll', updateMenuPosition, true)
    }
  }, [lessonMenu?.nodeId, lessonMenu?.anchor, offset, scale, readOnly])

  const layout = useMemo(() => {
    const nodeMap = new Map(nodes.map(node => [node.id, node]))

    const mainBranch = branches.find(
      branch => branch.branchType === 'main',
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
      branch =>
        branch.branchType === 'optional' &&
        nodes.some(node => node.branchId === branch.id),
    )

    const assigned = new Set<number>()
    const laneCounts = new Map<string, number>()

    for (let pass = 0; pass < optionalBranches.length + 1; pass++) {
      for (const branch of optionalBranches) {
        if (assigned.has(branch.id)) continue

        const branchNodes = nodes
          .filter(node => node.branchId === branch.id)
          .sort((a, b) => a.position - b.position)

        const firstNode = branchNodes[0]

        if (!firstNode) continue

        const entryConnection = connections.find(
          connection =>
            connection.toNodeId === firstNode.id &&
            connection.connectionType === 'branch_entry',
        )

        if (!entryConnection) continue

        const sourceNode = nodeMap.get(entryConnection.fromNodeId)

        if (!sourceNode) continue

        const sourceLayout = layouts.find(
          item => item.branch.id === sourceNode.branchId,
        )

        if (!sourceLayout) continue

        const sourceX =
          sourceLayout.left +
          CARD_CENTER_X +
          (sourceNode.position - 1) * CARD_STEP

        const laneKey = `${sourceNode.branchId}-${sourceNode.position}`
        const laneIndex = laneCounts.get(laneKey) ?? 0

        laneCounts.set(laneKey, laneIndex + 1)

        const direction = laneIndex % 2 === 0 ? -1 : 1
        const distance = Math.floor(laneIndex / 2) + 1

        layouts.push({
          branch,
          left: sourceX - CARD_CENTER_X,
          top:
            sourceLayout.top +
            direction * BRANCH_GAP_Y * distance,
          sourceNode,
        })

        assigned.add(branch.id)
      }
    }

    // Fallback for non-empty branches without a resolved entry connection.
    for (const branch of optionalBranches) {
      if (assigned.has(branch.id)) continue

      const index = layouts.filter(
        item => item.branch.branchType === 'optional',
      ).length

      layouts.push({
        branch,
        left: START_X,
        top: MAIN_Y + BRANCH_GAP_Y * (index + 1),
        sourceNode: null,
      })

      assigned.add(branch.id)
    }

    const branchBounds = layouts.map(item => {
      const branchNodes = nodes.filter(
        node => node.branchId === item.branch.id,
      )

      return getBranchDragBounds(branchNodes, EMPTY_CARD_OFFSETS)
    })

    const maxRight = Math.max(
      1200,
      ...layouts.map((item, index) => {
        const bounds = branchBounds[index]

        return (
          item.left +
          bounds.maxRight +
          BRANCH_PADDING +
          ADD_BUTTON_GAP +
          ADD_BUTTON_WIDTH +
          100
        )
      }),
    )

    const minTop = Math.min(
      80,
      ...layouts.map((item, index) => {
        return item.top + branchBounds[index].minY - 40
      }),
    )

    const maxBottom = Math.max(
      MAIN_Y + 350,
      ...layouts.map((item, index) => {
        return (
          item.top +
          branchBounds[index].maxBottom +
          BRANCH_PADDING +
          BRANCH_HEADER_HEIGHT +
          100
        )
      }),
    )

    return {
      branches: layouts,
      width: maxRight,
      height: maxBottom - minTop + 100,
      minTop,
    }
  }, [branches, nodes, connections])

  // Draw sequence connections and optional branch entries.
  const connectionLines = useMemo<ConnectionLine[]>(() => {
    const result: ConnectionLine[] = []

    for (const connection of connections) {
      const fromNode = nodes.find(
        node => node.id === connection.fromNodeId,
      )

      const toNode = nodes.find(
        node => node.id === connection.toNodeId,
      )

      if (!fromNode || !toNode) continue

      const fromLayout = layout.branches.find(
        item => item.branch.id === fromNode.branchId,
      )

      const toLayout = layout.branches.find(
        item => item.branch.id === toNode.branchId,
      )

      if (!fromLayout || !toLayout) continue

      const fromCenter = {
        x:
          fromLayout.left +
          CARD_CENTER_X +
          (fromNode.position - 1) * CARD_STEP,
        y: fromLayout.top + CARD_CENTER_Y,
      }

      const toCenter = {
        x:
          toLayout.left +
          CARD_CENTER_X +
          (toNode.position - 1) * CARD_STEP,
        y: toLayout.top + CARD_CENTER_Y,
      }

      if (connection.connectionType === 'sequence') {
        const movingRight = toCenter.x >= fromCenter.x

        result.push({
          id: connection.id,
          connectionType: 'sequence',
          from: {
            x:
              fromCenter.x +
              (movingRight ? CARD_WIDTH / 2 : -CARD_WIDTH / 2),
            y: fromCenter.y,
          },
          to: {
            x:
              toCenter.x +
              (movingRight ? -CARD_WIDTH / 2 : CARD_WIDTH / 2),
            y: toCenter.y,
          },
        })
      } else {
        const direction = toCenter.y > fromCenter.y ? 1 : -1

        result.push({
          id: connection.id,
          connectionType: 'branch_entry',
          from: {
            x: fromCenter.x,
            y: fromCenter.y + direction * (CARD_HEIGHT / 2),
          },
          to: {
            x: toCenter.x,
            y: toCenter.y - direction * (CARD_HEIGHT / 2),
          },
        })
      }
    }

    return result
  }, [connections, nodes, layout])

  function handleSelectLesson(
    nodeId: number,
    element: HTMLButtonElement,
  ) {
    onSelectLesson(nodeId)

    if (readOnly) {
      setLessonMenu(null)
      return
    }

    const node = nodes.find(item => item.id === nodeId)

    if (!node) return

    const branch = branches.find(
      item => item.id === node.branchId,
    )

    if (!branch || branch.archivedAt) {
      setLessonMenu(null)
      return
    }

    setLessonMenu({
      nodeId,
      branchType: branch.branchType,
      anchor: element,
      top: 0,
      left: 0,
    })
  }

  function handleAddSubBranch() {
    if (!lessonMenu || readOnly) return

    onAddSubBranch?.(lessonMenu.nodeId)
    setLessonMenu(null)
  }

  function handleMoveLesson(direction: 'left' | 'right') {
    if (!lessonMenu || readOnly) return

    onMoveLesson?.(lessonMenu.nodeId, direction)
    setLessonMenu(null)
  }

  function handleRemoveLesson() {
    if (!lessonMenu || readOnly) return

    onRemoveLesson?.(lessonMenu.nodeId)
    setLessonMenu(null)
  }

  const menuNode = lessonMenu
    ? nodes.find(node => node.id === lessonMenu.nodeId)
    : undefined

  const menuBranchNodes = menuNode
    ? nodes
        .filter(node => node.branchId === menuNode.branchId)
        .sort((a, b) => a.position - b.position)
    : []

  const menuNodeIndex = menuNode
    ? menuBranchNodes.findIndex(node => node.id === menuNode.id)
    : -1

  const canMoveLeft = menuNodeIndex > 0

  const canMoveRight =
    menuNodeIndex >= 0 &&
    menuNodeIndex < menuBranchNodes.length - 1

  const hasAttachedOptionalBranch = menuNode
    ? connections.some(connection => {
        if (
          connection.connectionType !== 'branch_entry' ||
          connection.fromNodeId !== menuNode.id
        ) {
          return false
        }

        const entryNode = nodes.find(
          node => node.id === connection.toNodeId,
        )

        if (!entryNode) return false

        const entryBranch = branches.find(
          branch => branch.id === entryNode.branchId,
        )

        return (
          entryBranch?.branchType === 'optional' &&
          nodes.some(node => node.branchId === entryBranch.id)
        )
      })
    : false

  const canRemove =
    Boolean(menuNode) &&
    !hasAttachedOptionalBranch

  const removalBlockedReason = hasAttachedOptionalBranch
    ? 'Remove every lesson from its optional branch before removing this lesson.'
    : undefined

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
      1,
    )

    setScale(Math.max(0.4, nextScale))
    setOffset({ x: 20, y: 20 })
    setLessonMenu(null)
  }

  const handleWheel = (
    event: React.WheelEvent<HTMLDivElement>,
  ) => {
    event.preventDefault()

    setScale(current => {
      const next = current - event.deltaY * 0.001
      return Math.min(2, Math.max(0.4, next))
    })
  }

  const handlePointerDown = (
    event: React.PointerEvent<HTMLDivElement>,
  ) => {
    const target = event.target as HTMLElement

    if (
      target.closest('button') ||
      (!readOnly && target.closest('.learning-branch')) ||
      target.closest('.learning-lesson-action-menu')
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
    event: React.PointerEvent<HTMLDivElement>,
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
    <div
      className={[
        'learning-tree-canvas',
        readOnly ? 'is-read-only' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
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
        ]
          .filter(Boolean)
          .join(' ')}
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
                markerWidth="10"
                markerHeight="10"
                refX="8"
                refY="4"
                orient="auto"
                markerUnits="userSpaceOnUse"
              >
                <path
                  d="M0,0 L0,8 L8,4 z"
                  fill="#6F9478"
                />
              </marker>
            </defs>

            {connectionLines.map(line => {
              const startX = line.from.x
              const startY = line.from.y - layout.minTop
              const endX = line.to.x
              const endY = line.to.y - layout.minTop

              let path: string

              if (line.connectionType === 'sequence') {
                const middleX = (startX + endX) / 2

                path = [
                  `M ${startX} ${startY}`,
                  `C ${middleX} ${startY},`,
                  `${middleX} ${endY},`,
                  `${endX} ${endY}`,
                ].join(' ')
              } else {
                const middleY = (startY + endY) / 2

                path = [
                  `M ${startX} ${startY}`,
                  `C ${startX} ${middleY},`,
                  `${endX} ${middleY},`,
                  `${endX} ${endY}`,
                ].join(' ')
              }

              return (
                <path
                  key={line.id}
                  d={path}
                  fill="none"
                  stroke="#6F9478"
                  strokeWidth="3"
                  strokeDasharray={
                    line.connectionType === 'branch_entry'
                      ? '7 5'
                      : undefined
                  }
                  markerEnd="url(#learning-tree-arrow)"
                />
              )
            })}
          </svg>

          <div
            className="learning-tree-canvas__branches"
            style={{
              transform: `translateY(${-layout.minTop}px)`,
            }}
          >
            {layout.branches.map(item => {
              const branchNodes = nodes
                .filter(node => node.branchId === item.branch.id)
                .sort((a, b) => a.position - b.position)

              const bounds = getBranchDragBounds(
                branchNodes,
                EMPTY_CARD_OFFSETS,
              )

              const sequenceWidth = Math.max(
                branchNodes.length * CARD_STEP - 34,
                bounds.rangeX,
              )

              const branchContentWidth =
                sequenceWidth +
                ADD_BUTTON_GAP +
                ADD_BUTTON_WIDTH

              return (
                <div
                  key={item.branch.id}
                  className="learning-tree-canvas__branch"
                  style={{
                    left: item.left + bounds.minX,
                    top: item.top + bounds.minY,
                  }}
                >
                  <LearningBranchComponent
                    branch={item.branch}
                    nodes={nodes}
                    selectedNodeId={selectedNodeId}
                    readOnly={readOnly}
                    cardOffsets={EMPTY_CARD_OFFSETS}
                    lessonStatuses={lessonStatuses}
                    containerStyle={{
                      width: branchContentWidth,
                      minWidth: branchContentWidth,
                      boxSizing: 'border-box',
                      minHeight:
                        BRANCH_HEADER_HEIGHT +
                        BRANCH_PADDING * 2 +
                        Math.max(135, bounds.rangeY + CARD_HEIGHT),
                    }}
                    onSelectLesson={handleSelectLesson}
                    onAddLesson={onAddLesson}
                  />
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {lessonMenu && !readOnly && (
        <LessonActionMenu
          branchType={lessonMenu.branchType}
          top={lessonMenu.top}
          left={lessonMenu.left}
          canMoveLeft={canMoveLeft}
          canMoveRight={canMoveRight}
          canRemove={canRemove}
          removalBlockedReason={removalBlockedReason}
          onMoveLeft={() => handleMoveLesson('left')}
          onMoveRight={() => handleMoveLesson('right')}
          onRemove={handleRemoveLesson}
          onAddSubBranch={handleAddSubBranch}
          onClose={() => setLessonMenu(null)}
        />
      )}
    </div>
  )
}
