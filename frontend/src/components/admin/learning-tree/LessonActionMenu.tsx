
type LessonActionMenuProps = {
  branchType: 'main' | 'optional'
  top: number
  left: number
  onAddSubBranch: () => void
  onClose: () => void
}

export default function LessonActionMenu({
  branchType,
  top,
  left,
  onAddSubBranch,
  onClose,
}: LessonActionMenuProps) {
  return (
    <div
      className="learning-lesson-action-menu"
      style={{ top, left }}
      role="menu"
      aria-label="Lesson actions"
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

      {branchType === 'main' && (
        <button
          type="button"
          className="learning-lesson-action-menu__item"
          onClick={onAddSubBranch}
          role="menuitem"
        >
          <span className="learning-lesson-action-menu__icon">＋</span>

          <span>
            <strong>Add sub-branch</strong>
            <small>Create an optional path from this lesson</small>
          </span>
        </button>
      )}

      {branchType === 'optional' && (
        <p className="learning-lesson-action-menu__note">
          This lesson belongs to an optional sub-branch.
        </p>
      )}
    </div>
  )
}
