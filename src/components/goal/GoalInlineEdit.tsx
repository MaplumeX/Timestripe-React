/**
 * 组件：GoalInlineEdit
 * 职责：目标标题与描述的内联编辑表单，提供基础键盘交互与聚焦管理。
 * 设计：
 * - 自动聚焦：挂载后聚焦标题输入框；
 * - 键盘：Enter 保存（不带 Shift），Esc 取消；
 * - 缩进：根据层级 level 进行左侧缩进以适配树形结构。
 * 性能：
 * - React.memo 包裹，避免父级状态变更导致的无关重渲染。
 */
import React, { useEffect, useRef } from 'react'

/**
 * GoalInlineEdit 组件入参
 * @property title 标题输入值
 * @property description 描述输入值
 * @property onTitleChange 标题变更回调
 * @property onDescriptionChange 描述变更回调
 * @property onSave 保存回调
 * @property onCancel 取消回调
 * @property level 层级缩进
 */
interface GoalInlineEditProps {
  title: string
  description: string
  onTitleChange: (title: string) => void
  onDescriptionChange: (description: string) => void
  onSave: () => void
  onCancel: () => void
  level?: number
}

export const GoalInlineEdit: React.FC<GoalInlineEditProps> = React.memo(({
  title,
  description,
  onTitleChange,
  onDescriptionChange,
  onSave,
  onCancel,
  level = 0
}) => {
  const titleInputRef = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (titleInputRef.current) {
      titleInputRef.current.focus()
    }
  }, [])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      onSave()
    } else if (e.key === 'Escape') {
      e.preventDefault()
      onCancel()
    }
  }

  const canSave = title.trim().length > 0

  return (
    <div 
      className="c-goal c-goal--editing"
      style={{ marginLeft: `${level * 20}px` }}
    >
      <div className="c-goal-edit__form">
        <input
          ref={titleInputRef}
          type="text"
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          onKeyDown={handleKeyDown}
          className="c-goal-edit__input"
          placeholder="Goal title..."
          aria-label="Goal title"
        />
        
        <textarea
          value={description}
          onChange={(e) => onDescriptionChange(e.target.value)}
          onKeyDown={handleKeyDown}
          className="c-goal-edit__textarea"
          placeholder="Description..."
          rows={2}
          aria-label="Goal description"
        />

        <div className="c-goal-edit__actions">
          <button 
            onClick={onCancel} 
            className="c-goal-edit__btn c-goal-edit__btn--cancel"
            type="button"
          >
            Cancel
          </button>
          <button 
            onClick={onSave} 
            className="c-goal-edit__btn c-goal-edit__btn--save" 
            disabled={!canSave}
            type="button"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  )
})

GoalInlineEdit.displayName = 'GoalInlineEdit'
