import React, { useState, useRef, useEffect } from 'react'
import { useData } from '../../contexts/DataContext'

interface TaskInputProps {
  onTaskCreated?: () => void
  placeholder?: string
  defaultDate?: Date
  className?: string
  horizon?: 'days' | 'weeks' | 'months' | 'years'
}

export const TaskInput: React.FC<TaskInputProps> = ({ 
  onTaskCreated, 
  placeholder = "Add a task...",
  defaultDate,
  className = "",
  horizon = 'days' 
}) => {
  const [isExpanded, setIsExpanded] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium')
  const [tags, setTags] = useState<string[]>([])
  const [dueDate, setDueDate] = useState<Date | undefined>(defaultDate)
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  
  const { createDayTask, createWeekTask, createMonthTask, createYearTask } = useData()
  const inputRef = useRef<HTMLInputElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const availableTags = ['Work', 'Personal', 'Health', 'Learning', 'Shopping', 'Family']

  useEffect(() => {
    if (isExpanded && inputRef.current) {
      inputRef.current.focus()
    }
  }, [isExpanded])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!title.trim()) return

    setIsLoading(true)
    try {
      const taskData = {
        title: title.trim(),
        description: description.trim() || undefined,
        completed: false,
        priority,
        tags,
        dueDate
      }

      // Use the appropriate creation method based on horizon
      switch (horizon) {
        case 'days':
          await createDayTask({ ...taskData, horizon: 'days' as const })
          break
        case 'weeks':
          await createWeekTask({ ...taskData, horizon: 'weeks' as const })
          break
        case 'months':
          await createMonthTask({ ...taskData, horizon: 'months' as const })
          break
        case 'years':
          await createYearTask({ ...taskData, horizon: 'years' as const })
          break
      }

      // Reset form
      setTitle('')
      setDescription('')
      setPriority('medium')
      setTags([])
      setDueDate(defaultDate)
      setShowAdvanced(false)
      setIsExpanded(false)
      
      onTaskCreated?.()
    } catch (error) {
      console.error('Failed to create task:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSubmit(e)
    } else if (e.key === 'Escape') {
      setIsExpanded(false)
      setTitle('')
      setDescription('')
      setShowAdvanced(false)
    }
  }

  const toggleTag = (tag: string) => {
    setTags(prev => 
      prev.includes(tag) 
        ? prev.filter(t => t !== tag)
        : [...prev, tag]
    )
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return '#dc3545'
      case 'medium': return '#ffc107'
      case 'low': return '#28a745'
      default: return '#6c757d'
    }
  }

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'high': return '🔴'
      case 'medium': return '🟡'
      case 'low': return '🟢'
      default: return '⚪'
    }
  }

  if (!isExpanded) {
    return (
      <div className={`task-input-compact ${className}`}>
        <div 
          className="task-input-trigger"
          onClick={() => setIsExpanded(true)}
        >
          <div className="add-checkbox"></div>
          <span className="placeholder-text">{placeholder}</span>
        </div>
      </div>
    )
  }

  return (
    <div className={`task-input-expanded ${className}`}>
      <form onSubmit={handleSubmit} className="task-input-form">
        <div className="task-input-header">
          <input
            ref={inputRef}
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            className="task-title-input"
            disabled={isLoading}
          />
          <div className="task-input-actions">
            <button
              type="button"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="task-action-btn"
              title="More options"
            >
              ⚙️
            </button>
            <button
              type="button"
              onClick={() => {
                setIsExpanded(false)
                setTitle('')
                setDescription('')
                setShowAdvanced(false)
              }}
              className="task-action-btn"
              title="Cancel"
            >
              ✕
            </button>
            <button
              type="submit"
              disabled={!title.trim() || isLoading}
              className="task-submit-btn"
              title="Add task"
            >
              {isLoading ? '⏳' : '✓'}
            </button>
          </div>
        </div>

        {showAdvanced && (
          <div className="task-advanced-options">
            <div className="form-group">
              <label>Description</label>
              <textarea
                ref={textareaRef}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Add description..."
                rows={2}
                className="task-description-input"
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Priority</label>
                <div className="priority-selector">
                  {(['low', 'medium', 'high'] as const).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPriority(p)}
                      className={`priority-btn ${priority === p ? 'active' : ''}`}
                      style={{ '--priority-color': getPriorityColor(p) } as React.CSSProperties}
                    >
                      <span className="priority-icon">{getPriorityIcon(p)}</span>
                      <span className="priority-label">{p}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label>Due Date</label>
                <input
                  type="date"
                  value={dueDate ? dueDate.toISOString().split('T')[0] : ''}
                  onChange={(e) => setDueDate(e.target.value ? new Date(e.target.value) : undefined)}
                  className="task-date-input"
                />
              </div>
            </div>

            <div className="form-group">
              <label>Tags</label>
              <div className="tag-selector">
                {availableTags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className={`tag-btn ${tags.includes(tag) ? 'active' : ''}`}
                    style={{ '--tag-color': getPriorityColor(tag) } as React.CSSProperties}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="task-input-footer">
          <div className="task-preview">
            {title && (
              <div className="preview-item">
                <span className="preview-title">{title}</span>
                <div className="preview-meta">
                  <span 
                    className="preview-priority"
                    style={{ backgroundColor: getPriorityColor(priority) }}
                  >
                    {priority}
                  </span>
                  {tags.length > 0 && (
                    <span className="preview-tags">
                      {tags.join(', ')}
                    </span>
                  )}
                  {dueDate && (
                    <span className="preview-date">
                      {dueDate.toLocaleDateString()}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
          <div className="keyboard-hints">
            <span className="hint">Enter to save</span>
            <span className="hint">Esc to cancel</span>
          </div>
        </div>
      </form>
    </div>
  )
}