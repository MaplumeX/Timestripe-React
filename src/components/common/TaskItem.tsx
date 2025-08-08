import React, { useState } from 'react'
import { useData } from '../../contexts/DataContext'
import { Task } from '../../types'

interface TaskItemProps {
  task: Task
  onTaskUpdated?: () => void
  showDate?: boolean
}

export const TaskItem: React.FC<TaskItemProps> = ({ 
  task, 
  onTaskUpdated, 
  showDate = false 
}) => {
  const [isEditing, setIsEditing] = useState(false)
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [editTitle, setEditTitle] = useState(task.title)
  const [editDescription, setEditDescription] = useState(task.description || '')
  const [editPriority, setEditPriority] = useState(task.priority)
  const [editTags, setEditTags] = useState(task.tags)
  const [editDueDate, setEditDueDate] = useState(task.dueDate)
  
  const { updateTask, deleteTask } = useData()

  const toggleTask = async () => {
    try {
      await updateTask(task.id, { completed: !task.completed })
      onTaskUpdated?.()
    } catch (error) {
      console.error('Failed to toggle task:', error)
    }
  }

  const handleSave = async () => {
    try {
      await updateTask(task.id, {
        title: editTitle.trim(),
        description: editDescription.trim() || undefined,
        priority: editPriority,
        tags: editTags,
        dueDate: editDueDate
      })
      setIsEditing(false)
      onTaskUpdated?.()
    } catch (error) {
      console.error('Failed to update task:', error)
    }
  }

  const handleDelete = async () => {
    try {
      await deleteTask(task.id)
      setIsMenuOpen(false)
      onTaskUpdated?.()
    } catch (error) {
      console.error('Failed to delete task:', error)
    }
  }

  const handleCancel = () => {
    setEditTitle(task.title)
    setEditDescription(task.description || '')
    setEditPriority(task.priority)
    setEditTags(task.tags)
    setEditDueDate(task.dueDate)
    setIsEditing(false)
  }

  const getPriorityColor = (priority?: string) => {
    switch (priority) {
      case 'high': return '#dc3545'
      case 'medium': return '#ffc107'
      case 'low': return '#28a745'
      default: return '#6c757d'
    }
  }

  const getCategoryColor = (category?: string) => {
    switch (category) {
      case 'Work': return '#007bff'
      case 'Personal': return '#28a745'
      case 'Health': return '#dc3545'
      case 'Learning': return '#ffc107'
      default: return '#6c757d'
    }
  }

  const availableTags = ['Work', 'Personal', 'Health', 'Learning', 'Shopping', 'Family']

  const toggleTag = (tag: string) => {
    setEditTags(prev => 
      prev.includes(tag) 
        ? prev.filter(t => t !== tag)
        : [...prev, tag]
    )
  }

  if (isEditing) {
    return (
      <div className="task-item editing">
        <div className="task-edit-form">
          <input
            type="text"
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            className="task-edit-input"
            placeholder="Task title..."
            autoFocus
          />
          <textarea
            value={editDescription}
            onChange={(e) => setEditDescription(e.target.value)}
            className="task-edit-textarea"
            placeholder="Description..."
            rows={2}
          />
          
          <div className="task-edit-row">
            <div className="task-edit-priority">
              <label>Priority:</label>
              <select 
                value={editPriority}
                onChange={(e) => setEditPriority(e.target.value as 'low' | 'medium' | 'high')}
                className="task-edit-select"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            
            <div className="task-edit-date">
              <label>Due Date:</label>
              <input
                type="date"
                value={editDueDate ? editDueDate.toISOString().split('T')[0] : ''}
                onChange={(e) => setEditDueDate(e.target.value ? new Date(e.target.value) : undefined)}
                className="task-edit-date-input"
              />
            </div>
          </div>

          <div className="task-edit-tags">
            <label>Tags:</label>
            <div className="tag-selector">
              {availableTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleTag(tag)}
                  className={`tag-btn ${editTags.includes(tag) ? 'active' : ''}`}
                  style={{ '--tag-color': getCategoryColor(tag) } as React.CSSProperties}
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          <div className="task-edit-actions">
            <button onClick={handleCancel} className="task-edit-btn cancel">
              Cancel
            </button>
            <button onClick={handleSave} className="task-edit-btn save" disabled={!editTitle.trim()}>
              Save
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={`task-item ${task.completed ? 'completed' : ''}`}>
      <div className="task-checkbox">
        <input
          type="checkbox"
          checked={task.completed}
          onChange={toggleTask}
        />
      </div>
      
      <div className="task-content">
        <div className="task-title">{task.title}</div>
        
        {task.description && (
          <div className="task-description">{task.description}</div>
        )}
        
        <div className="task-meta">
          {showDate && task.dueDate && (
            <span className="task-day">
              {new Date(task.dueDate).toLocaleDateString()}
            </span>
          )}
          
          {task.tags.length > 0 && (
            <span 
              className="task-category"
              style={{ backgroundColor: getCategoryColor(task.tags[0]) }}
            >
              {task.tags[0]}
            </span>
          )}
          
          {task.tags.length > 1 && (
            <span className="task-more-tags">+{task.tags.length - 1}</span>
          )}
        </div>
      </div>

      <div className="task-actions">
        <div 
          className="task-priority"
          style={{ backgroundColor: getPriorityColor(task.priority) }}
          title={`Priority: ${task.priority}`}
        />
        
        <div className="task-menu">
          <button 
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="task-menu-btn"
            title="More options"
          >
            ⋮
          </button>
          
          {isMenuOpen && (
            <div className="task-menu-dropdown">
              <button 
                onClick={() => {
                  setIsEditing(true)
                  setIsMenuOpen(false)
                }}
                className="menu-item"
              >
                ✏️ Edit
              </button>
              <button 
                onClick={() => {
                  setIsMenuOpen(false)
                  // Duplicate task functionality would go here
                }}
                className="menu-item"
              >
                📋 Duplicate
              </button>
              <button 
                onClick={handleDelete}
                className="menu-item delete"
              >
                🗑️ Delete
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}