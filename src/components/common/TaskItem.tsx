import React, { useState } from 'react'
import { useData } from '../../contexts/DataContext'
import { Task } from '../../types'
import { TaskEditModal } from './TaskEditModal'
import { TaskInput } from './TaskInput'

interface TaskItemProps {
  task: Task
  onTaskUpdated?: () => void
  showDate?: boolean
  level?: number  // 层级深度用于缩进显示
  onTaskSwitch?: (task: Task) => void
}

export const TaskItem: React.FC<TaskItemProps> = ({ 
  task, 
  onTaskUpdated, 
  showDate = false,
  level = 0,
  onTaskSwitch
}) => {
  const [isEditing, setIsEditing] = useState(false)
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const taskItemRef = React.useRef<HTMLDivElement>(null)
  const menuButtonRef = React.useRef<HTMLButtonElement>(null)
  const colorPickerButtonRef = React.useRef<HTMLButtonElement>(null)
  const colorPickerTimeoutRef = React.useRef<number | null>(null)
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 })
  const [colorPickerPosition, setColorPickerPosition] = useState({ top: 0, left: 0 })
  const [showColorPicker, setShowColorPicker] = useState(false)
  const [editTitle, setEditTitle] = useState(task.title)
  const [editDescription, setEditDescription] = useState(task.description || '')
  const [editTags, setEditTags] = useState(task.tags)
  const [editDueDate, setEditDueDate] = useState(task.dueDate)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showChildren, setShowChildren] = useState(true)
  const [childTasks, setChildTasks] = useState<Task[]>([])
  const [currentEditingTask, setCurrentEditingTask] = useState<Task>(task)
  const [showAddSubTaskInput, setShowAddSubTaskInput] = useState(false)
  
  const { updateTask, deleteTask, getChildTasks } = useData()

  // 加载子任务
  React.useEffect(() => {
    if (task.childrenIds.length > 0) {
      loadChildTasks()
    }
  }, [task.childrenIds])

  // 处理点击外部关闭菜单
  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (taskItemRef.current && !taskItemRef.current.contains(event.target as Node) && isMenuOpen) {
        setIsMenuOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isMenuOpen])

  // 组件卸载时清理定时器
  React.useEffect(() => {
    return () => {
      if (colorPickerTimeoutRef.current) {
        window.clearTimeout(colorPickerTimeoutRef.current)
        colorPickerTimeoutRef.current = null
      }
    }
  }, [])

  // 计算下拉菜单位置
  React.useEffect(() => {
    if (isMenuOpen && menuButtonRef.current) {
      const buttonRect = menuButtonRef.current.getBoundingClientRect()
      const viewportWidth = window.innerWidth
      const viewportHeight = window.innerHeight
      
      // 计算菜单位置（按钮右下角）
      let left = buttonRect.right + 4
      let top = buttonRect.top
      
      // 检查是否会超出右边界
      const menuWidth = 160 // 最小宽度
      if (left + menuWidth > viewportWidth) {
        left = buttonRect.left - menuWidth - 4
      }
      
      // 检查是否会超出下边界
      const menuHeight = 200 // 估计高度
      if (top + menuHeight > viewportHeight) {
        top = buttonRect.bottom - menuHeight
      }
      
      // 确保不超出左边界
      if (left < 0) {
        left = 4
      }
      
      // 确保不超出上边界
      if (top < 0) {
        top = 4
      }
      
      setMenuPosition({ top, left })
    }
  }, [isMenuOpen])

  // 计算颜色选择器位置
  React.useEffect(() => {
    if (showColorPicker && isMenuOpen && colorPickerButtonRef.current) {
      const buttonRect = colorPickerButtonRef.current.getBoundingClientRect()
      const viewportWidth = window.innerWidth
      const viewportHeight = window.innerHeight
      
      // 颜色选择器显示在按钮右侧
      let left = buttonRect.right + 4
      let top = buttonRect.top
      
      const pickerWidth = 200
      const pickerHeight = 180
      
      // 检查是否会超出右边界
      if (left + pickerWidth > viewportWidth) {
        left = buttonRect.left - pickerWidth - 4
      }
      
      // 检查是否会超出下边界
      if (top + pickerHeight > viewportHeight) {
        top = buttonRect.bottom - pickerHeight
      }
      
      // 确保不超出左边界
      if (left < 0) {
        left = 4
      }
      
      // 确保不超出上边界
      if (top < 0) {
        top = 4
      }
      
      setColorPickerPosition({ top, left })
    }
  }, [showColorPicker, isMenuOpen])

  const loadChildTasks = async () => {
    try {
      const children = await getChildTasks(task.id)
      setChildTasks(children)
    } catch (error) {
      console.error('Failed to load child tasks:', error)
    }
  }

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
        tags: editTags,
        dueDate: editDueDate
      })
      setIsEditing(false)
      onTaskUpdated?.()
    } catch (error) {
      console.error('Failed to update task:', error)
    }
  }

  
  const handleCancel = () => {
    setEditTitle(task.title)
    setEditDescription(task.description || '')
    setEditTags(task.tags)
    setEditDueDate(task.dueDate)
    setIsEditing(false)
  }

  
  const handleModalDelete = (taskId: string) => {
    deleteTask(taskId)
    onTaskUpdated?.()
  }

  const handleTaskSwitch = (targetTask: Task) => {
    // 切换到目标任务
    setCurrentEditingTask(targetTask)
    // 模态框保持打开状态，内容会自动更新
  }

  
  const toggleChildrenVisibility = () => {
    setShowChildren(!showChildren)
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

  
  const availableColors = [
    '#ffffff', // 默认白色
    '#ffebee', // 浅红
    '#e8f5e8', // 浅绿
    '#e3f2fd', // 浅蓝
    '#fff3e0', // 浅橙
    '#f3e5f5', // 浅紫
    '#e0f2f1', // 浅青
    '#fff8e1', // 浅黄
    '#fce4ec', // 浅粉
    '#e8eaf6', // 浅靛蓝
  ]

  const handleBackgroundColorChange = async (color: string) => {
    try {
      await updateTask(task.id, { backgroundColor: color || undefined })
      setIsMenuOpen(false)
      setShowColorPicker(false)
      onTaskUpdated?.()
    } catch (error) {
      console.error('Failed to update task background color:', error)
    }
  }

  // 悬停显示颜色选择器
  const handleColorPickerMouseEnter = () => {
    // 清除可能存在的关闭定时器
    if (colorPickerTimeoutRef.current) {
      window.clearTimeout(colorPickerTimeoutRef.current)
      colorPickerTimeoutRef.current = null
    }
    setShowColorPicker(true)
  }

  // 关闭颜色选择器（延迟关闭）
  const handleColorPickerMouseLeave = () => {
    // 设置50ms延迟关闭，允许鼠标移动到颜色选择器
    colorPickerTimeoutRef.current = setTimeout(() => {
      setShowColorPicker(false)
      colorPickerTimeoutRef.current = null
    }, 50)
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
          
          <div className="task-edit-date">
            <label>Due Date:</label>
            <input
              type="date"
              value={editDueDate ? editDueDate.toISOString().split('T')[0] : ''}
              onChange={(e) => setEditDueDate(e.target.value ? new Date(e.target.value) : undefined)}
              className="task-edit-date-input"
            />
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
    <div className="task-item-container">
      <div 
        ref={taskItemRef}
        className={`task-item ${task.completed ? 'completed' : ''} ${isMenuOpen ? 'menu-open' : ''} ${task.backgroundColor ? 'has-background' : ''}`}
        style={{ 
          marginLeft: `${level * 20}px`,
          '--task-bg-color': task.backgroundColor || 'transparent',
          opacity: task.completed ? 0.7 : 1
        } as React.CSSProperties}
        tabIndex={isMenuOpen ? 0 : -1}
        onMouseLeave={() => {
          // 只有当菜单没有打开时才允许失去焦点效果
          if (!isMenuOpen) {
            // 可以在这里添加其他逻辑
          }
        }}
      >
        {/* 层级控制 - 始终保留位置以确保对齐 */}
        <div className="task-hierarchy-controls">
          {task.childrenIds.length > 0 ? (
            <button
              onClick={toggleChildrenVisibility}
              className="hierarchy-toggle"
              title={showChildren ? 'Collapse subtasks' : 'Expand subtasks'}
            >
              {showChildren ? '▼' : '▶'}
            </button>
          ) : (
            <div className="hierarchy-spacer"></div>
          )}
        </div>

        <div className="task-checkbox">
          <input
            type="checkbox"
            checked={task.completed}
            onChange={toggleTask}
          />
        </div>
      
      <div 
        className="task-content"
        onClick={() => setShowEditModal(true)}
        style={{ cursor: 'pointer' }}
      >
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
        
        <div className="task-menu">
          <button 
            ref={menuButtonRef}
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="task-menu-btn"
            title="More options"
          >
            ⋮
          </button>
          
          {isMenuOpen && (
            <div 
              className="task-menu-dropdown"
              style={{
                top: `${menuPosition.top}px`,
                left: `${menuPosition.left}px`
              }}
            >
              <button 
                onClick={() => {
                  setShowEditModal(true)
                  setIsMenuOpen(false)
                }}
                className="menu-item"
              >
                ✏️ Edit
              </button>
              <button
                onClick={() => {
                  setShowAddSubTaskInput(true)
                  setIsMenuOpen(false)
                }}
                className="menu-item"
              >
                ➕ Add SubTask
              </button>
                <button 
                ref={colorPickerButtonRef}
                onMouseEnter={handleColorPickerMouseEnter}
                onMouseLeave={handleColorPickerMouseLeave}
                className="menu-item"
              >
                <span className="menu-item-text">🎨 Color</span>
                <span className="menu-item-arrow">▶</span>
              </button>
              {showColorPicker && (
                <div 
                  className="color-picker-dropdown"
                  style={{
                    top: `${colorPickerPosition.top}px`,
                    left: `${colorPickerPosition.left}px`
                  }}
                  onMouseEnter={handleColorPickerMouseEnter}
                  onMouseLeave={handleColorPickerMouseLeave}
                >
                  <div className="color-picker-title">选择背景颜色</div>
                  <div className="color-grid">
                    {availableColors.map((color) => (
                      <button
                        key={color}
                        onClick={() => handleBackgroundColorChange(color)}
                        className={`color-option ${task.backgroundColor === color ? 'selected' : ''}`}
                        style={{ backgroundColor: color }}
                        title={color === '#ffffff' ? '默认' : color}
                      >
                        {task.backgroundColor === color && '✓'}
                      </button>
                    ))}
                  </div>
                  <div className="color-picker-actions">
                    <button
                      onClick={() => handleBackgroundColorChange('')}
                      className="color-reset-btn"
                    >
                      重置为默认
                    </button>
                  </div>
                </div>
              )}
              <button 
                onClick={() => {
                  handleModalDelete(task.id)
                  setIsMenuOpen(false)
                }}
                className="menu-item delete"
              >
                🗑️ Delete
              </button>
            </div>
          )}
        </div>
      </div>
      
        <TaskEditModal
          isOpen={showEditModal}
          onClose={() => {
            setShowEditModal(false)
            setCurrentEditingTask(task) // 重置为原始任务
          }}
          task={currentEditingTask}
          onTaskUpdated={(updatedTask) => {
            updateTask(currentEditingTask.id, updatedTask)
            onTaskUpdated?.()
          }}
          onTaskDeleted={(taskId) => {
            deleteTask(taskId)
            setShowEditModal(false)
            onTaskUpdated?.()
          }}
          onTaskSwitch={handleTaskSwitch}
        />
      </div>
      
      {/* 子任务渲染 */}
      {(showChildren || showAddSubTaskInput) && (
        <div className="child-tasks">
          {showChildren && childTasks.map((childTask) => (
            <TaskItem
              key={childTask.id}
              task={childTask}
              onTaskUpdated={onTaskUpdated}
              showDate={showDate}
              level={level + 1}
              onTaskSwitch={onTaskSwitch}
            />
          ))}
          
          {/* 添加子任务输入框 */}
          {showAddSubTaskInput && (
            <TaskInput
              onTaskCreated={() => {
                setShowAddSubTaskInput(false)
                loadChildTasks()
                onTaskUpdated?.()
              }}
              placeholder="Add a subtask..."
              parentTaskId={task.id}
              horizon={task.horizon === 'hours' ? 'days' : task.horizon}
              level={level + 1}
              autoExpand={true}
            />
          )}
        </div>
      )}
    </div>
  )
}