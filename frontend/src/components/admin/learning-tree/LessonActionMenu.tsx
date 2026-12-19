
type LessonActionMenuProps = {
  branchType: 'main' | 'optional'
  top: number
  left: number
  canMoveLeft?: boolean
  canMoveRight?: boolean
  canRemove?: boolean
  removalBlockedReason?: string
  onMoveLeft?: () => void
  onMoveRight?: () => void
  onRemove?: () => void
  onAddSubBranch: () => void
  onClose: () => void
}

export default function LessonActionMenu({
  branchType,
  top,
  left,
  canMoveLeft = false,
  canMoveRight = false,
  canRemove = false,
  removalBlockedReason,
  onMoveLeft,
  onMoveRight,
  onRemove,
  onAddSubBranch,
  onClose,
}: LessonActionMenuProps) {
  return (
    <div
      className="learning-lesson-action-menu"
      style={{ top, left }}
      role="menu"
      aria-label="Lesson actions"
      onPointerDown={event => event.stopPropagation()}
    >
      <div className="learning-lesson-action-menu__header">
        <span>Lesson actions</span>

        <button
          type="button"
          className="learning-lesson-action-menu__close"
          onClick={onClose}
          aria-label="Close menu"
        >
          ×
        </button>
      </div>

      <button
        type="button"
        className="learning-lesson-action-menu__item"
        onClick={onMoveLeft}
        disabled={!canMoveLeft || !onMoveLeft}
        role="menuitem"
      >
        <span className="learning-lesson-action-menu__icon">←</span>
        <strong>Move left</strong>
      </button>

      <button
        type="button"
        className="learning-lesson-action-menu__item"
        onClick={onMoveRight}
        disabled={!canMoveRight || !onMoveRight}
        role="menuitem"
      >
        <span className="learning-lesson-action-menu__icon">→</span>
        <strong>Move right</strong>
      </button>

      {branchType === 'main' && (
        <button
          type="button"
          className="learning-lesson-action-menu__item"
          onClick={onAddSubBranch}
          role="menuitem"
        >
          <span className="learning-lesson-action-menu__icon">＋</span>
          <strong>Add sub-branch</strong>
        </button>
      )}

      <div className="learning-lesson-action-menu__divider" />

      <button
        type="button"
        className="learning-lesson-action-menu__item learning-lesson-action-menu__item--danger"
        onClick={onRemove}
        disabled={!canRemove || !onRemove}
        role="menuitem"
      >
        <span className="learning-lesson-action-menu__icon">−</span>
        <strong>Return to library</strong>
      </button>

      {!canRemove && removalBlockedReason && (
        <p className="learning-lesson-action-menu__note">
          {removalBlockedReason}
        </p>
      )}
    </div>
  )
}
