import React, { useEffect, useRef } from 'react'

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

  // 自动聚焦到标题输入框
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
