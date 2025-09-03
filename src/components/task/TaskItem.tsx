import React, { useRef, useEffect, useCallback, useState } from 'react'
import { Task } from '../../types'
import { useTaskActions } from '../../hooks/task/useTaskActions'
import { useTaskHierarchy } from '../../hooks/task/useTaskHierarchy'
import { useTaskState } from '../../hooks/task/useTaskState'
import { TaskMenu } from './TaskMenu'
import { TaskInlineEdit } from './TaskInlineEdit'
import { TaskEditModal } from '../common/TaskEditModal'
import { TaskInput } from '../common/TaskInput'
import { ExpandIcon, CollapseIcon, MoreIcon, NotesIcon } from '../icons'

/**
 * 从父任务的时间字段推导出子任务的 defaultDate
 * 基于父任务的计划时间字段，按精度优先级返回合适的日期
 */
function getDefaultDateFromTask(task: Task): Date {
  // 优先使用最精确的时间字段
  if (task.plannedDay) {
    return new Date(task.plannedDay)
  }
  
  if (task.plannedMonth) {
    return new Date(task.plannedYear, task.plannedMonth - 1, 1)
  }
  
  // 兜底使用年份
  return new Date(task.plannedYear, 0, 1)
}

interface TaskItemProps {
  task: Task
  onTaskUpdated?: () => void
  showDate?: boolean
  level?: number
  onTaskSwitch?: (task: Task) => void
}

export const TaskItem: React.FC<TaskItemProps> = React.memo(({ 
  task, 
  onTaskUpdated, 
  showDate = false,
  level = 0,
  onTaskSwitch
}) => {
  const taskItemRef = useRef<HTMLDivElement>(null)
  const [showEditModal, setShowEditModal] = useState(false)
  const [colorPickerTimeout, setColorPickerTimeout] = useState<number | null>(null)

  // 自定义hooks
  const { state, actions } = useTaskState(task)
  const taskActions = useTaskActions({ task, onTaskUpdated })
  const hierarchy = useTaskHierarchy({ task, onTaskUpdated })

  // 清理定时器
  useEffect(() => {
    return () => {
      if (colorPickerTimeout) {
        window.clearTimeout(colorPickerTimeout)
      }
    }
  }, [colorPickerTimeout])

  // 同步任务变化到状态 - 只在任务ID或关键字段变化时更新
  useEffect(() => {
    actions.resetEditForm(task)
  }, [task.id, task.title, task.description, actions.resetEditForm])

  // 处理点击外部关闭菜单
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (taskItemRef.current && 
          !taskItemRef.current.contains(event.target as Node) && 
          state.isMenuOpen) {
        actions.closeMenu()
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [state.isMenuOpen, actions])

  // 任务操作处理
  const handleToggleComplete = useCallback(async () => {
    try {
      actions.setUIState('loading')
      await taskActions.toggleComplete()
      actions.setUIState('idle')
    } catch (error) {
      actions.setError('Failed to update task')
    }
  }, [taskActions, actions])

  const handleInlineEditSave = useCallback(async () => {
    try {
      actions.setUIState('loading')
      await taskActions.updateBatch({
        title: state.editTitle.trim(),
        description: state.editDescription.trim() || undefined
      })
      actions.setUIState('idle')
    } catch (error) {
      actions.setError('Failed to save task')
    }
  }, [taskActions, actions, state.editTitle, state.editDescription])

  const handleInlineEditCancel = useCallback(() => {
    actions.resetEditForm(task)
    actions.setUIState('idle')
  }, [task, actions])

  // 菜单操作处理
  const handleEdit = useCallback(() => {
    setShowEditModal(true)
  }, [])

  const handleAddSubTask = useCallback(() => {
    hierarchy.toggleAddSubTaskInput()
  }, [hierarchy])

  const handleDelete = useCallback(async () => {
    try {
      actions.setUIState('loading')
      await taskActions.deleteCurrentTask()
    } catch (error) {
      actions.setError('Failed to delete task')
    }
  }, [taskActions, actions])

  const handleColorChange = useCallback(async (color: string) => {
    try {
      await taskActions.updateBackgroundColor(color)
    } catch (error) {
      actions.setError('Failed to update color')
    }
  }, [taskActions, actions])

  // 颜色选择器延迟处理
  const handleColorPickerMouseEnter = useCallback(() => {
    if (colorPickerTimeout) {
      window.clearTimeout(colorPickerTimeout)
      setColorPickerTimeout(null)
    }
    actions.showColorPicker()
  }, [actions, colorPickerTimeout])

  const handleColorPickerMouseLeave = useCallback(() => {
    const timeout = window.setTimeout(() => {
      actions.hideColorPicker()
      setColorPickerTimeout(null)
    }, 50)
    setColorPickerTimeout(timeout)
  }, [actions])

  // 模态框处理
  const handleTaskSwitch = useCallback((targetTask: Task) => {
    actions.setCurrentEditingTask(targetTask)
  }, [actions])

  const handleModalTaskUpdated = useCallback((updatedTask: Partial<Task>) => {
    taskActions.updateBatch(updatedTask)
    onTaskUpdated?.()
  }, [taskActions, onTaskUpdated])

  const handleModalTaskDeleted = useCallback((_taskId: string) => {
    taskActions.deleteCurrentTask()
    setShowEditModal(false)
    onTaskUpdated?.()
  }, [taskActions, onTaskUpdated])

  // 渲染内联编辑状态
  if (state.uiState === 'editing') {
    return (
      <TaskInlineEdit
        title={state.editTitle}
        description={state.editDescription}
        onTitleChange={actions.setEditTitle}
        onDescriptionChange={actions.setEditDescription}
        onSave={handleInlineEditSave}
        onCancel={handleInlineEditCancel}
        level={level}
      />
    )
  }

  // 主要任务显示
  return (
    <>
      {/* 父任务主体 */}
      <div 
        ref={taskItemRef}
        className={`task-item ${task.completed ? 'completed' : ''} ${state.isMenuOpen ? 'menu-open' : ''} ${task.backgroundColor ? 'has-background' : ''}`}
        style={{ 
          marginLeft: `${level * 20}px`,
          '--task-bg-color': task.backgroundColor || 'transparent',
          opacity: task.completed ? 0.7 : 1
        } as React.CSSProperties}
        tabIndex={state.isMenuOpen ? 0 : -1}
      >
        {/* 拖拽句柄区域 */}
        <div className="drag-handle" title="Drag to reorder">
          ⋮⋮
        </div>

        {/* 层级控制按钮 */}
        <div className="task-hierarchy-controls">
          {hierarchy.hasChildren ? (
            <button
              onClick={hierarchy.toggleChildrenVisibility}
              className="hierarchy-toggle"
              title={hierarchy.showChildren ? 'Collapse subtasks' : 'Expand subtasks'}
              type="button"
              aria-expanded={hierarchy.showChildren}
              disabled={hierarchy.loading}
            >
              {hierarchy.loading ? '⏳' : hierarchy.showChildren ? <ExpandIcon /> : <CollapseIcon />}
            </button>
          ) : (
            <div className="hierarchy-spacer" />
          )}
        </div>

        {/* 复选框 */}
        <div className="task-checkbox" data-no-drag>
          <input
            type="checkbox"
            checked={task.completed}
            onChange={handleToggleComplete}
            disabled={state.uiState === 'loading'}
            aria-label={`Mark task "${task.title}" as ${task.completed ? 'incomplete' : 'complete'}`}
          />
        </div>
      
        {/* 任务内容 */}
        <div 
          className="task-content"
          data-no-drag
          onClick={() => setShowEditModal(true)}
          style={{ cursor: 'pointer' }}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              setShowEditModal(true)
            }
          }}
        >
          <div className="task-title-row">
            <div className="task-title">{task.title}</div>
            {task.description && (
              <div className="task-description-indicator">
                <NotesIcon 
                  size="small" 
                  color="var(--icon-color-muted)"
                  title="This task has a description"
                  aria-label="Task has description"
                />
              </div>
            )}
          </div>
        </div>

        {/* 任务操作菜单 */}
        <div className="task-actions" data-no-drag>
          <TaskMenu
            isOpen={state.isMenuOpen}
            onToggle={actions.toggleMenu}
            onClose={actions.closeMenu}
            onEdit={handleEdit}
            onAddSubTask={handleAddSubTask}
            onDelete={handleDelete}
            showColorPicker={state.showColorPicker}
            onShowColorPicker={handleColorPickerMouseEnter}
            onHideColorPicker={handleColorPickerMouseLeave}
            currentBackgroundColor={task.backgroundColor}
            onColorChange={handleColorChange}
          />
        </div>
      </div>

      {/* 子任务列表 - 渲染在父任务下方 */}
      {hierarchy.showChildren && hierarchy.childTasks.map((childTask) => (
        <TaskItem
          key={childTask.id}
          task={childTask}
          onTaskUpdated={hierarchy.handleChildTaskUpdated}
          showDate={showDate}
          level={level + 1}
          onTaskSwitch={onTaskSwitch}
        />
      ))}
      
      {/* 添加子任务输入框 */}
      {hierarchy.showAddSubTaskInput && (
        <TaskInput
          onTaskCreated={() => {
            hierarchy.handleChildTaskUpdated()
          }}
          placeholder="Add a subtask..."
          parentTaskId={task.id}
          horizon={task.horizon === 'hours' ? 'days' : task.horizon}
          level={level + 1}
          autoExpand={true}
          defaultDate={getDefaultDateFromTask(task)}
        />
      )}
      
      {/* 编辑模态框 */}
      <TaskEditModal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false)
          actions.setCurrentEditingTask(task)
        }}
        task={state.currentEditingTask}
        onTaskUpdated={handleModalTaskUpdated}
        onTaskDeleted={handleModalTaskDeleted}
        onTaskSwitch={handleTaskSwitch}
      />
    </>
  )
})

TaskItem.displayName = 'TaskItem'