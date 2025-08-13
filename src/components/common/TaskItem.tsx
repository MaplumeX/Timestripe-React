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
  const [editTitle, setEditTitle] = useState(task.title)
  const [editDescription, setEditDescription] = useState(task.description || '')
  const [editPriority, setEditPriority] = useState(task.priority)
  const [editTags, setEditTags] = useState(task.tags)
  const [editDueDate, setEditDueDate] = useState(task.dueDate)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showChildren, setShowChildren] = useState(true)
  const [childTasks, setChildTasks] = useState<Task[]>([])
  const [currentEditingTask, setCurrentEditingTask] = useState<Task>(task)
  const [showAddSubTaskInput, setShowAddSubTaskInput] = useState(false)
  
  const { updateTask, deleteTask, getChildTasks, createSubTask } = useData()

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

  
  const handleCancel = () => {
    setEditTitle(task.title)
    setEditDescription(task.description || '')
    setEditPriority(task.priority)
    setEditTags(task.tags)
    setEditDueDate(task.dueDate)
    setIsEditing(false)
  }

  const handleModalEdit = (updatedTask: Partial<Task>) => {
    updateTask(task.id, updatedTask)
    onTaskUpdated?.()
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

  const handleCreateSubTask = async () => {
    try {
      await createSubTask(task.id, {
        title: 'New subtask',
        description: '',
        completed: false,
        priority: 'medium',
        tags: [],
        horizon: task.horizon,
        childrenIds: []
      })
      await loadChildTasks()
      onTaskUpdated?.()
    } catch (error) {
      console.error('Failed to create subtask:', error)
    }
  }

  const toggleChildrenVisibility = () => {
    setShowChildren(!showChildren)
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
    <div className="task-item-container">
      <div 
        ref={taskItemRef}
        className={`task-item ${task.completed ? 'completed' : ''} ${isMenuOpen ? 'menu-open' : ''}`}
        style={{ marginLeft: `${level * 20}px` }}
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
                ➕ Add Subtask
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