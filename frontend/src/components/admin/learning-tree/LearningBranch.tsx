
import type {
  LearningBranch as LearningBranchType,
  LearningNode,
} from '../../../services/learningMapService'

import LearningLessonCard from './LearningLessonCard'

type LearningBranchProps = {
  branch: LearningBranchType
  nodes: LearningNode[]
  selectedNodeId: number | null
  readOnly?: boolean
  onSelectLesson: (
    nodeId: number,
    element: HTMLButtonElement
  ) => void
  onAddLesson?: (branchId: number) => void
}

export default function LearningBranch({
  branch,
  nodes,
  selectedNodeId,
  readOnly = false,
  onSelectLesson,
  onAddLesson,
}: LearningBranchProps) {
  const sortedNodes = [...nodes]
    .filter(node => node.branchId === branch.id)
    .sort((a, b) => a.position - b.position)

  return (
    <section
      className={[
        'learning-branch',
        `learning-branch--${branch.branchType}`,
        branch.archivedAt ? 'is-archived' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="learning-branch__header">
        <div>
          <span className="learning-branch__type">
            {branch.branchType === 'main'
              ? 'MAIN PATH'
              : 'OPTIONAL PATH'}
          </span>

          <h3 className="learning-branch__name">
            {branch.name}
          </h3>
        </div>

        {branch.archivedAt && (
          <span className="learning-branch__archived">
            Archived
          </span>
        )}
      </div>

      <div className="learning-branch__sequence">
        {sortedNodes.map((node, index) => (
          <div
            className="learning-branch__item"
            key={node.id}
          >
            <LearningLessonCard
              lesson={node.lesson}
              position={index + 1}
              branchType={branch.branchType}
              selected={selectedNodeId === node.id}
              archived={Boolean(branch.archivedAt)}
              onClick={element =>
                onSelectLesson(node.id, element)
              }
            />

            {index < sortedNodes.length - 1 && (
              <div
                className="learning-branch__connector"
                aria-hidden="true"
              >
                <span />
              </div>
            )}
          </div>
        ))}

        {!readOnly &&
          !branch.archivedAt &&
          onAddLesson && (
            <button
              type="button"
              className="learning-branch__add"
              onClick={() => onAddLesson(branch.id)}
              aria-label={`Add lesson to ${branch.name}`}
            >
              <span>+</span>
              <small>Add lesson</small>
            </button>
          )}

        {sortedNodes.length === 0 && (
          <p className="learning-branch__empty">
            No lessons in this branch yet.
          </p>
        )}
      </div>
    </section>
  )
}
