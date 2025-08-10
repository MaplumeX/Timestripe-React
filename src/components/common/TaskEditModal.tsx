import React, { useState, useEffect, useRef } from 'react'
import { Task } from '../../types'
import { useData } from '../../contexts/DataContext'

interface TaskEditModalProps {
  isOpen: boolean
  onClose: () => void
  task: Task | null
  onTaskUpdated: (updatedTask: Partial<Task>) => void
  onTaskDeleted: (taskId: string) => void
  onTaskSwitch?: (task: Task) => void
}

export const TaskEditModal: React.FC<TaskEditModalProps> = ({
  isOpen,
  onClose,
  task,
  onTaskUpdated,
  onTaskDeleted,
  onTaskSwitch
}) => {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [completed, setCompleted] = useState(false)
  const [isFocusMode, setIsFocusMode] = useState(false)
  const [showNoteInput, setShowNoteInput] = useState(false)
  const [showMoreMenu, setShowMoreMenu] = useState(false)
  const [parentPath, setParentPath] = useState<Task[]>([])
  
  const modalRef = useRef<HTMLDivElement>(null)
  const titleInputRef = useRef<HTMLInputElement>(null)
  const { pinItem, favoriteItem, getTaskById } = useData()

  useEffect(() => {
    if (task) {
      setTitle(task.title)
      setDescription(task.description || '')
      setCompleted(task.completed)
      setShowNoteInput(!!task.description)
      
      // 如果是子任务，获取父任务路径
      if (task.parentId) {
        loadParentPath(task.parentId)
      } else {
        setParentPath([])
      }
    }
  }, [task])

  const loadParentPath = async (parentId: string) => {
    try {
      const path: Task[] = []
      let currentParentId = parentId
      
      while (currentParentId) {
        const parentTask = await getTaskById(currentParentId)
        if (parentTask) {
          path.unshift(parentTask) // 添加到开头，保持正确的顺序
          currentParentId = parentTask.parentId || ''
        } else {
          break
        }
      }
      
      setParentPath(path)
    } catch (error) {
      console.error('Failed to load parent path:', error)
      setParentPath([])
    }
  }

  useEffect(() => {
    if (isOpen && titleInputRef.current && !isFocusMode) {
      setTimeout(() => {
        if (titleInputRef.current) {
          titleInputRef.current.focus()
          // 将光标定位到文本末尾，而不是全选
          const length = titleInputRef.current.value.length
          titleInputRef.current.setSelectionRange(length, length)
        }
      }, 150)
    }
  }, [isOpen, isFocusMode])

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
        handleSave()
      }
    }

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (isFocusMode) {
          setIsFocusMode(false)
        } else {
          handleSave()
        }
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      document.addEventListener('keydown', handleEscape)
      document.body.style.overflow = 'hidden'
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleEscape)
      document.body.style.overflow = 'unset'
    }
  }, [isOpen, isFocusMode, title, description, completed])

  const handleSave = () => {
    if (!task) return

    const updatedTask: Partial<Task> = {
      title: title.trim() || 'Untitled',
      description: description.trim() || undefined,
      completed
    }

    onTaskUpdated(updatedTask)
    onClose()
  }

  const handleDelete = () => {
    if (!task) return
    if (window.confirm('Are you sure you want to delete this task?')) {
      onTaskDeleted(task.id)
      onClose()
    }
  }

  const handleFavorite = async () => {
    if (!task) return
    try {
      await favoriteItem({
        type: 'task',
        itemId: task.id,
        title: task.title,
        description: task.description
      })
    } catch (error) {
      console.error('Failed to favorite task:', error)
    }
  }

  const handlePin = async () => {
    if (!task) return
    try {
      await pinItem({
        type: 'task',
        itemId: task.id,
        title: task.title,
        description: task.description
      })
    } catch (error) {
      console.error('Failed to pin task:', error)
    }
  }

  const renderBreadcrumb = () => {
    // 如果是子任务，显示可点击的面包屑路径
    if (task?.parentId && parentPath.length > 0) {
      return (
        <div className="breadcrumb-container">
          {parentPath.map((parent, index) => (
            <React.Fragment key={parent.id}>
              <span 
                className="breadcrumb-item"
                onClick={() => onTaskSwitch?.(parent)}
              >
                {parent.title}
              </span>
              {index < parentPath.length - 1 && (
                <span className="breadcrumb-separator"> › </span>
              )}
            </React.Fragment>
          ))}
        </div>
      )
    }
    
    // 否则显示日期
    const date = task?.dueDate ? new Date(task.dueDate) : new Date()
    return date.toLocaleDateString('en-US', { 
      month: 'long', 
      day: 'numeric'
    })
  }

  const handleShare = () => {
    if (!task) return
    const shareData = {
      title: task.title,
      text: `Task: ${task.title}${task.description ? '\n\n' + task.description : ''}`,
      url: window.location.href
    }
    
    if (navigator.share) {
      navigator.share(shareData)
    } else {
      navigator.clipboard.writeText(`${shareData.title}\n${shareData.text}`)
      alert('Task details copied to clipboard!')
    }
  }

  if (!isOpen || !task) return null

  if (isFocusMode) {
    return (
      <div className="timestripe-focus-mode">
        <div className="focus-mode-content">
          <div className="focus-mode-header">
            <button 
              className="focus-mode-exit"
              onClick={() => setIsFocusMode(false)}
              title="Exit Focus Mode"
            >
              ←
            </button>
          </div>
          <div className="focus-mode-task">
            <input
              ref={titleInputRef}
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="What needs to be done?"
              className="focus-mode-title"
            />
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add any notes or details..."
              className="focus-mode-description"
              rows={10}
            />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="timestripe-modal-overlay">
      <div className="timestripe-modal" ref={modalRef}>
        {/* Header Bar */}
        <div className="timestripe-header">
          <div className="header-left">
            <div className={`date-stamp ${task?.parentId && parentPath.length > 0 ? 'breadcrumb-path' : ''}`}>
              {renderBreadcrumb()}
            </div>
          </div>
          <div className="header-right">
            <button 
              className="header-icon" 
              onClick={handleFavorite}
              title="Add to Favorites"
            >
              ♡
            </button>
            <button 
              className="header-icon" 
              onClick={handlePin}
              title="Pin Task"
            >
              📌
            </button>
            <button 
              className="header-icon" 
              onClick={() => setIsFocusMode(true)}
              title="Focus Mode"
            >
              ⤢
            </button>
            <button 
              className="header-icon" 
              onClick={onClose}
              title="Close"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="timestripe-content">
          <div className="task-main">
            <div className="task-checkbox-container">
              <input
                type="checkbox"
                checked={completed}
                onChange={(e) => setCompleted(e.target.checked)}
                className="task-checkbox-large"
              />
            </div>
            <div className="task-title-container">
              <input
                ref={titleInputRef}
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Task title"
                className="task-title-large"
              />
            </div>
          </div>

          {/* Contextual Actions */}
          <div className="contextual-actions">
            <button 
              className={`action-item ${showNoteInput ? 'active' : ''}`}
              onClick={() => setShowNoteInput(!showNoteInput)}
            >
              📝 Add note
            </button>
            <button className="action-item">
              📋 Add subgoal
            </button>
          </div>

          {/* Note Input (conditionally shown) */}
          {showNoteInput && (
            <div className="note-input-section">
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Add a note..."
                className="note-textarea"
                rows={4}
              />
            </div>
          )}
        </div>

        {/* Footer Toolbar */}
        <div className="timestripe-footer">
          <div className="footer-left">
            <div className="icon-toolbar">
              <div className="more-menu-container">
                <button 
                  className="toolbar-icon"
                  onClick={() => setShowMoreMenu(!showMoreMenu)}
                  title="More Options"
                >
                  ⋯
                </button>
                {showMoreMenu && (
                  <div className="more-menu">
                    <button className="menu-item" onClick={handleDelete}>
                      🗑️ Delete Task
                    </button>
                    <button className="menu-item">
                      📋 Duplicate
                    </button>
                    <button className="menu-item">
                      🔗 Copy Link
                    </button>
                  </div>
                )}
              </div>
              <button className="toolbar-icon" title="Adjust Horizon">
                ⚡
              </button>
              <button className="toolbar-icon" title="Attach File">
                📎
              </button>
              <button className="toolbar-icon" title="Embed Content">
                &lt;/&gt;
              </button>
              <button className="toolbar-icon" title="Move to...">
                →
              </button>
            </div>
          </div>
          <div className="footer-right">
            <button className="share-button" onClick={handleShare}>
              Share
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}