import React, { useEffect, useRef } from 'react'

interface TaskInlineEditProps {
  title: string
  description: string
  onTitleChange: (title: string) => void
  onDescriptionChange: (description: string) => void
  onSave: () => void
  onCancel: () => void
  level?: number
}

export const TaskInlineEdit: React.FC<TaskInlineEditProps> = React.memo(({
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
      className="task-item editing"
      style={{ marginLeft: `${level * 20}px` }}
    >
      <div className="task-edit-form">
        <input
          ref={titleInputRef}
          type="text"
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          onKeyDown={handleKeyDown}
          className="task-edit-input"
          placeholder="Task title..."
          aria-label="Task title"
        />
        
        <textarea
          value={description}
          onChange={(e) => onDescriptionChange(e.target.value)}
          onKeyDown={handleKeyDown}
          className="task-edit-textarea"
          placeholder="Description..."
          rows={2}
          aria-label="Task description"
        />

        <div className="task-edit-actions">
          <button 
            onClick={onCancel} 
            className="task-edit-btn cancel"
            type="button"
          >
            Cancel
          </button>
          <button 
            onClick={onSave} 
            className="task-edit-btn save" 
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

TaskInlineEdit.displayName = 'TaskInlineEdit'