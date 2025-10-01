import React, { useState, useEffect, useRef } from 'react'
import { Task } from '../../types'
import { useData } from '../../contexts/DataContext'
import { useSettings } from '../../contexts/SettingsContext'
import { useNotification } from '../../contexts/NotificationContext'
import { TaskColorPicker } from '../task/TaskColorPicker'
import { generateTimeRangeDisplay } from '../../utils/timeRangeDisplay'
import { 
  FavoriteIcon, 
  PinIcon, 
  FocusIcon, 
  CloseIcon, 
  DeleteIcon, 
  ColorIcon, 
  AddIcon, 
  MoreIcon, 
  ExpandIcon, 
  CollapseIcon, 
  BackIcon,
  AdjustIcon,
  AttachIcon,
  EmbedIcon,
  MoveIcon
} from '../icons'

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
  const [showMoreMenu, setShowMoreMenu] = useState(false)
  const [showColorPicker, setShowColorPicker] = useState(false)
  const [parentPath, setParentPath] = useState<Task[]>([])
  const [subTasks, setSubTasks] = useState<Task[]>([])
  const [isPinning, setIsPinning] = useState(false)

  const modalRef = useRef<HTMLDivElement>(null)
  const titleInputRef = useRef<HTMLInputElement>(null)
  const descriptionTextareaRef = useRef<HTMLTextAreaElement>(null)
  const colorPickerButtonRef = useRef<HTMLButtonElement>(null)
  const { favoriteItem, getTaskById, getChildTasks, updateTask, toggleTaskPin, tasks } = useData()
  const { dateDisplayMode } = useSettings()
  const { showSuccess, showError } = useNotification()

  // 🔥 关键修复：直接从最新的 tasks 数组中获取任务，确保始终使用最新状态
  const currentTask = task ? tasks.find(t => t.id === task.id) || task : task

  useEffect(() => {
    if (task) {
      setTitle(task.title)
      setDescription(task.description || '')
      setCompleted(task.completed)

      // 如果是子任务，获取父任务路径
      if (task.parentId) {
        loadParentPath(task.parentId)
      } else {
        setParentPath([])
      }

      // 获取子任务列表
      loadSubTasks(task.id)
    }
  }, [task, task?.isPinned])  // 添加 isPinned 到依赖项，确保 pin 状态变化时更新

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
    onTaskDeleted(task.id)
    onClose()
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
    if (!task || isPinning) return

    setIsPinning(true)
    try {
      const previousState = task.isPinned
      const action = previousState ? '取消收藏' : '收藏'

      await toggleTaskPin(task.id)
      // 移除本地状态更新，让DataContext自动处理状态同步

      // 显示成功通知
      showSuccess(`${action}成功`, `任务"${task.title}"已${action}`)
    } catch (error) {
      console.error('Failed to toggle task pin:', error)
      // 显示错误通知
      showError('操作失败', '收藏状态切换失败，请稍后重试')
    } finally {
      setIsPinning(false)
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
                title={`${parent.title} (${generateTimeRangeDisplay(parent, dateDisplayMode)})`}
              >
                {parent.title}
              </span>
              {index < parentPath.length - 1 && (
                <span className="breadcrumb-separator"> › </span>
              )}
            </React.Fragment>
          ))}
          <span className="breadcrumb-separator"> › </span>
          <span className="breadcrumb-current">
            {generateTimeRangeDisplay(task, dateDisplayMode)}
          </span>
        </div>
      )
    }
    
    // 根据任务的时间精度显示相应的时间范围
    return generateTimeRangeDisplay(task!, dateDisplayMode)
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

  const handleColorChange = async (color: string) => {
    if (!task) return
    try {
      const updatedTask: Partial<Task> = { backgroundColor: color }
      await updateTask(task.id, updatedTask)
      onTaskUpdated(updatedTask)
      setShowColorPicker(false)
      setShowMoreMenu(false)
    } catch (error) {
      console.error('Failed to update task color:', error)
    }
  }

  const handleAddSubTask = () => {
    // TODO: 实现添加子任务功能
    // 可以显示一个子任务输入框或者导航到子任务创建界面
    setShowMoreMenu(false)
  }

  // 自动扩展textarea高度
  const autoResizeTextarea = (textarea: HTMLTextAreaElement) => {
    textarea.style.height = 'auto'
    textarea.style.height = Math.max(120, textarea.scrollHeight) + 'px'
  }

  const handleDescriptionChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setDescription(e.target.value)
    autoResizeTextarea(e.target)
  }

  // 初始化textarea高度
  useEffect(() => {
    if (descriptionTextareaRef.current && isOpen) {
      // 延迟执行，确保DOM已更新
      setTimeout(() => {
        if (descriptionTextareaRef.current) {
          autoResizeTextarea(descriptionTextareaRef.current)
        }
      }, 100)
    }
  }, [isOpen, task])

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
              <BackIcon />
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
              onChange={handleDescriptionChange}
              placeholder="Add any notes or details..."
              className="focus-mode-description"
            />
          </div>
        </div>
      </div>
    )
  }

  // 递归子任务组件 - 简化版（仅显示，不支持添加）
  const SubTaskItem = ({
    subTask,
    level = 0,
    onUpdate,
    onDelete
  }: {
    subTask: Task;
    level?: number;
    onUpdate?: (taskId: string, updates: Partial<Task>) => void;
    onDelete?: (taskId: string) => void;
  }) => {
    const [childSubTasks, setChildSubTasks] = useState<Task[]>([])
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
    
    return (
      <div className="subtask-nested-container" style={{ marginLeft: `${level * 20}px` }}>
        <div className="subtask-item">
          {childSubTasks.length > 0 ? (
            <button
              className="subtask-expand-btn"
              onClick={() => setExpanded(!expanded)}
              title={expanded ? "折叠" : "展开"}
            >
              {expanded ? <ExpandIcon /> : <CollapseIcon />}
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
              <CloseIcon />
            </button>
          </div>
        </div>
        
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
              <FavoriteIcon />
            </button>
            <button
              className={`header-icon ${currentTask?.isPinned ? 'active' : ''} ${isPinning ? 'loading' : ''}`}
              onClick={handlePin}
              disabled={isPinning}
              title={isPinning ? '处理中...' : (currentTask?.isPinned ? "取消收藏" : "收藏任务")}
            >
              {isPinning ? (
                <span className="loading-spinner">⟳</span>
              ) : (
                <PinIcon />
              )}
            </button>
            <button 
              className="header-icon" 
              onClick={() => setIsFocusMode(true)}
              title="Focus Mode"
            >
              <FocusIcon />
            </button>
            <button 
              className="header-icon" 
              onClick={onClose}
              title="Close"
            >
              <CloseIcon />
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

          {/* Subtasks Section - Display Only */}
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
                  />
                ))}
              </div>
            )}
          </div>

          {/* Note Input Section */}
          <div className="note-input-section">
            <textarea
              ref={descriptionTextareaRef}
              value={description}
              onChange={handleDescriptionChange}
              placeholder="Add a note..."
              className="note-textarea"
            />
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
                  <MoreIcon />
                </button>
                {showMoreMenu && (
                  <div className="more-menu">
                    <button className="menu-item" onClick={handleDelete}>
                      <DeleteIcon /> Delete
                    </button>
                    <button 
                      ref={colorPickerButtonRef}
                      className="menu-item"
                      onMouseEnter={() => setShowColorPicker(true)}
                      onMouseLeave={() => setShowColorPicker(false)}
                    >
                      <span className="menu-item-text"><ColorIcon /> Color</span>
                      <span className="menu-item-arrow"><CollapseIcon /></span>
                    </button>
                    <button className="menu-item" onClick={handleAddSubTask}>
                      <AddIcon /> Add SubTask
                    </button>
                    
                    <TaskColorPicker
                      isVisible={showColorPicker}
                      isMenuOpen={showMoreMenu}
                      triggerRef={colorPickerButtonRef}
                      currentColor={task?.backgroundColor}
                      onColorChange={handleColorChange}
                      onMouseEnter={() => setShowColorPicker(true)}
                      onMouseLeave={() => setShowColorPicker(false)}
                    />
                  </div>
                )}
              </div>
              <button className="toolbar-icon" title="Adjust Horizon">
                <AdjustIcon size="small" />
              </button>
              <button className="toolbar-icon" title="Attach File">
                <AttachIcon size="small" />
              </button>
              <button className="toolbar-icon" title="Embed Content">
                <EmbedIcon size="small" />
              </button>
              <button className="toolbar-icon" title="Move to...">
                <MoveIcon size="small" />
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