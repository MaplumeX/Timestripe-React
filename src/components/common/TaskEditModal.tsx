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
  const [subTasks, setSubTasks] = useState<Task[]>([])
  const [newSubTaskTitle, setNewSubTaskTitle] = useState('')
  const [showAddSubTask, setShowAddSubTask] = useState(false)
  
  const modalRef = useRef<HTMLDivElement>(null)
  const titleInputRef = useRef<HTMLInputElement>(null)
  const newSubTaskInputRef = useRef<HTMLInputElement>(null)
  const { pinItem, favoriteItem, getTaskById, getChildTasks, createSubTask, updateTask } = useData()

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
      
      // 获取子任务列表
      loadSubTasks(task.id)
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

  const loadSubTasks = async (taskId: string) => {
    try {
      const children = await getChildTasks(taskId)
      setSubTasks(children)
    } catch (error) {
      console.error('Failed to load subtasks:', error)
      setSubTasks([])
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
    if (showAddSubTask && newSubTaskInputRef.current) {
      setTimeout(() => {
        if (newSubTaskInputRef.current) {
          newSubTaskInputRef.current.focus()
        }
      }, 150)
    }
  }, [showAddSubTask])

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

  const handleAddSubTask = async () => {
    if (!task || !newSubTaskTitle.trim()) return
    
    try {
      const newSubTask = await createSubTask(task.id, {
        title: newSubTaskTitle.trim(),
        description: '',
        completed: false,
        priority: 'medium',
        tags: [],
        horizon: task.horizon,
        childrenIds: []
      })
      
      setSubTasks(prev => [...prev, newSubTask])
      setNewSubTaskTitle('')
      setShowAddSubTask(false)
    } catch (error) {
      console.error('Failed to create subtask:', error)
    }
  }

  const handleSubTaskToggle = async (subTask: Task, completed: boolean) => {
    try {
      await updateTask(subTask.id, { completed })
      setSubTasks(prev =>
        prev.map(t => t.id === subTask.id ? { ...t, completed } : t)
      )
    } catch (error) {
      console.error('Failed to update subtask:', error)
    }
  }

  const handleSubTaskDelete = async (subTaskId: string) => {
    if (!task || !window.confirm('Are you sure you want to delete this subtask?')) return
    
    try {
      // 从当前任务的childrenIds中移除
      const updatedChildrenIds = task.childrenIds.filter(id => id !== subTaskId)
      await updateTask(task.id, { childrenIds: updatedChildrenIds })
      
      // 刷新子任务列表
      await loadSubTasks(task.id)
    } catch (error) {
      console.error('Failed to delete subtask:', error)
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

  // 递归子任务组件
  const SubTaskItem = ({
    subTask,
    level = 0,
    onUpdate,
    onDelete,
    onAddChild
  }: {
    subTask: Task;
    level?: number;
    onUpdate?: (taskId: string, updates: Partial<Task>) => void;
    onDelete?: (taskId: string) => void;
    onAddChild?: (parentId: string, title: string) => Promise<Task>;
  }) => {
    const [childSubTasks, setChildSubTasks] = useState<Task[]>([])
    const [showAddChildSubTask, setShowAddChildSubTask] = useState(false)
    const [newChildSubTaskTitle, setNewChildSubTaskTitle] = useState('')
    const [expanded, setExpanded] = useState(true)
    
    // 加载子子任务
    const loadChildSubTasks = async () => {
      try {
        const children = await getChildTasks(subTask.id)
        setChildSubTasks(children)
      } catch (error) {
        console.error('Failed to load child subtasks:', error)
      }
    }
    
    useEffect(() => {
      loadChildSubTasks()
    }, [subTask.id])
    
    // 切换子任务完成状态
    const handleSubTaskToggle = async (taskId: string, completed: boolean) => {
      try {
        await updateTask(taskId, { completed })
        // 更新本地状态
        if (taskId === subTask.id) {
          const updatedSubTask = { ...subTask, completed }
          setSubTasks(subTasks.map(t => t.id === taskId ? updatedSubTask : t))
          onUpdate?.(taskId, { completed })
        } else {
          // 更新子子任务
          setChildSubTasks(childSubTasks.map(t => t.id === taskId ? { ...t, completed } : t))
          onUpdate?.(taskId, { completed })
        }
      } catch (error) {
        console.error('Failed to update subtask:', error)
      }
    }
    
    // 删除子任务
    const handleSubTaskDelete = async (taskId: string) => {
      if (!window.confirm('确定要删除这个子任务吗？')) return
      
      try {
        // 从父任务的childrenIds中移除
        if (taskId === subTask.id) {
          const updatedChildrenIds = task?.childrenIds.filter(id => id !== taskId) || []
          await updateTask(task?.id || '', { childrenIds: updatedChildrenIds })
          setSubTasks(subTasks.filter(t => t.id !== taskId))
          onDelete?.(taskId)
        } else {
          // 删除子子任务
          const updatedChildrenIds = subTask.childrenIds.filter(id => id !== taskId)
          await updateTask(subTask.id, { childrenIds: updatedChildrenIds })
          setChildSubTasks(childSubTasks.filter(t => t.id !== taskId))
          onDelete?.(taskId)
        }
      } catch (error) {
        console.error('Failed to delete subtask:', error)
      }
    }
    
    // 添加子子任务
    const handleAddChildSubTask = async () => {
      if (!newChildSubTaskTitle.trim()) return
      
      try {
        const newSubTask = await createSubTask(subTask.id, {
          title: newChildSubTaskTitle.trim(),
          description: '',
          completed: false,
          priority: 'medium',
          tags: [],
          horizon: subTask.horizon,
          childrenIds: []
        })
        
        setChildSubTasks([...childSubTasks, newSubTask])
        setNewChildSubTaskTitle('')
        setShowAddChildSubTask(false)
      } catch (error) {
        console.error('Failed to create child subtask:', error)
      }
    }
    
    return (
      <div className="subtask-nested-container" style={{ marginLeft: `${level * 20}px` }}>
        <div className="subtask-item">
          {childSubTasks.length > 0 ? (
            <button
              className="subtask-expand-btn"
              onClick={() => setExpanded(!expanded)}
              title={expanded ? "折叠" : "展开"}
            >
              {expanded ? '▼' : '▶'}
            </button>
          ) : (
            <div className="subtask-expand-placeholder"></div>
          )}
          
          <div className="subtask-checkbox-container">
            <input
              type="checkbox"
              checked={subTask.completed}
              onChange={(e) => handleSubTaskToggle(subTask.id, e.target.checked)}
              className="subtask-checkbox"
            />
          </div>
          
          <div className="subtask-title-container">
            <span
              className={`subtask-title ${subTask.completed ? 'completed' : ''}`}
              onClick={() => onTaskSwitch?.(subTask)}
              style={{ cursor: 'pointer' }}
            >
              {subTask.title}
            </span>
          </div>
          
          <div className="subtask-actions">
            <button
              className="subtask-delete-btn"
              onClick={() => handleSubTaskDelete(subTask.id)}
              title="删除子任务"
            >
              ✕
            </button>
          </div>
        </div>
        
        {/* 子子任务输入框 */}
        {showAddChildSubTask && (
          <div className="add-subtask-container">
            <input
              type="text"
              value={newChildSubTaskTitle}
              onChange={(e) => setNewChildSubTaskTitle(e.target.value)}
              placeholder="添加子子任务..."
              className="add-subtask-input"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handleAddChildSubTask()
                } else if (e.key === 'Escape') {
                  setShowAddChildSubTask(false)
                  setNewChildSubTaskTitle('')
                }
              }}
              autoFocus
            />
            <div className="add-subtask-actions">
              <button
                className="add-subtask-btn"
                onClick={handleAddChildSubTask}
                disabled={!newChildSubTaskTitle.trim()}
              >
                添加
              </button>
              <button
                className="cancel-subtask-btn"
                onClick={() => {
                  setShowAddChildSubTask(false)
                  setNewChildSubTaskTitle('')
                }}
              >
                取消
              </button>
            </div>
          </div>
        )}
        
        {/* 递归渲染子子任务 */}
        {expanded && childSubTasks.length > 0 && (
          <div className="subtask-children">
            {childSubTasks.map(childSubTask => (
              <SubTaskItem
                key={childSubTask.id}
                subTask={childSubTask}
                level={level + 1}
                onUpdate={onUpdate}
                onDelete={onDelete}
                onAddChild={onAddChild}
              />
            ))}
          </div>
        )}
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
            <button
              className={`action-item ${showAddSubTask ? 'active' : ''}`}
              onClick={() => setShowAddSubTask(!showAddSubTask)}
            >
              📋 Add subtask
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

          {/* Subtasks Section */}
          <div className="subtasks-section">
            {subTasks.length > 0 && (
              <div className="subtasks-list">
                {subTasks.map((subTask) => (
                  <SubTaskItem
                    key={subTask.id}
                    subTask={subTask}
                    level={0}
                    onUpdate={(taskId, updates) => {
                      setSubTasks(subTasks.map(t =>
                        t.id === taskId ? { ...t, ...updates } : t
                      ));
                    }}
                    onDelete={(taskId) => {
                      setSubTasks(subTasks.filter(t => t.id !== taskId));
                    }}
                    onAddChild={async (parentId, title) => {
                      return await createSubTask(parentId, {
                        title,
                        description: '',
                        completed: false,
                        priority: 'medium',
                        tags: [],
                        horizon: task?.horizon || 'day',
                        childrenIds: []
                      });
                    }}
                  />
                ))}
              </div>
            )}

            {/* Add Subtask Input */}
            {showAddSubTask && (
              <div className="add-subtask-container">
                <input
                  ref={newSubTaskInputRef}
                  type="text"
                  value={newSubTaskTitle}
                  onChange={(e) => setNewSubTaskTitle(e.target.value)}
                  placeholder="Add a subtask..."
                  className="add-subtask-input"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      handleAddSubTask()
                    } else if (e.key === 'Escape') {
                      setShowAddSubTask(false)
                      setNewSubTaskTitle('')
                    }
                  }}
                />
                <div className="add-subtask-actions">
                  <button
                    className="add-subtask-btn"
                    onClick={handleAddSubTask}
                    disabled={!newSubTaskTitle.trim()}
                  >
                    Add
                  </button>
                  <button
                    className="cancel-subtask-btn"
                    onClick={() => {
                      setShowAddSubTask(false)
                      setNewSubTaskTitle('')
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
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