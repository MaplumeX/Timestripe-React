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
      className="goal-item editing"
      style={{ marginLeft: `${level * 20}px` }}
    >
      <div className="goal-edit-form">
        <input
          ref={titleInputRef}
          type="text"
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          onKeyDown={handleKeyDown}
          className="goal-edit-input"
          placeholder="Goal title..."
          aria-label="Goal title"
        />
        
        <textarea
          value={description}
          onChange={(e) => onDescriptionChange(e.target.value)}
          onKeyDown={handleKeyDown}
          className="goal-edit-textarea"
          placeholder="Description..."
          rows={2}
          aria-label="Goal description"
        />

        <div className="goal-edit-actions">
          <button 
            onClick={onCancel} 
            className="goal-edit-btn cancel"
            type="button"
          >
            Cancel
          </button>
          <button 
            onClick={onSave} 
            className="goal-edit-btn save" 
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