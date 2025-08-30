import React, { useState, useRef, useEffect } from 'react'
import { useData } from '../../contexts/DataContext'

interface TaskInputProps {
  onTaskCreated?: () => void
  placeholder?: string
  defaultDate?: Date
  className?: string
  horizon?: 'days' | 'weeks' | 'months' | 'years'
  parentTaskId?: string  // 用于创建子任务
  level?: number         // 层级深度
  autoExpand?: boolean   // 是否自动展开输入框
}

export const TaskInput: React.FC<TaskInputProps> = ({
  onTaskCreated,
  placeholder = "Add a task...",
  defaultDate: _defaultDate,
  className = "",
  horizon = 'days',
  parentTaskId,
  level = 0,
  autoExpand = false
}) => {
  const [isExpanded, setIsExpanded] = useState(autoExpand)
  const [title, setTitle] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  
  const { createDayTask, createWeekTask, createMonthTask, createYearTask, createSubTask } = useData()
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (isExpanded && inputRef.current) {
      inputRef.current.focus()
    }
  }, [isExpanded])

  const handleSubmit = async (e: React.FormEvent, keepOpen = true) => {
    e.preventDefault()
    
    if (!title.trim()) return

    setIsLoading(true)
    try {
      const taskData = {
        title: title.trim(),
        description: undefined,
        completed: false,
        childrenIds: [],
        level: 0,
        sortOrder: 0, // 临时设置，DataService会自动重新计算正确值
        defaultDate: _defaultDate || new Date() // 传递defaultDate给DataContext方法
      }

      // 如果有父任务ID，创建子任务
      if (parentTaskId) {
        await createSubTask(parentTaskId, {
          ...taskData,
          horizon
        })
      } else {
        // 否则根据horizon创建根任务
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
      }

      // Reset form
      setTitle('')
      
      if (keepOpen) {
        // Keep isExpanded as true to allow continuous task input
        setIsExpanded(true)
        // Auto-focus back to title input for next task
        setTimeout(() => {
          if (inputRef.current) {
            inputRef.current.focus()
          }
        }, 50)
      }
      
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
    }
  }

  const handleBlur = async () => {
    // If there's content, submit the task when losing focus
    if (title.trim()) {
      await handleSubmit({ preventDefault: () => {} } as React.FormEvent, false)
    }
    // Close the input box
    setIsExpanded(false)
    setTitle('')
  }

  if (!isExpanded) {
    return (
      <div 
        className={`task-input-compact ${className}`}
        style={{ marginLeft: `${level * 20}px` }}
      >
        <div 
          className="task-input-trigger"
          onClick={() => setIsExpanded(true)}
        >
          {/* 拖拽句柄占位空间 - 保持与TaskItem布局一致 */}
          <div className="drag-handle-spacer"></div>
          
          {/* 层级控制 - 留出箭头位置以确保对齐 */}
          <div className="task-hierarchy-controls">
            <div className="hierarchy-spacer"></div>
          </div>
          <div className="add-checkbox"></div>
          <span className="placeholder-text">{placeholder}</span>
        </div>
      </div>
    )
  }

  return (
    <div 
      className={`task-item task-input-active ${className}`}
      style={{ marginLeft: `${level * 20}px` }}
    >
      {/* 拖拽句柄占位空间 - 保持与TaskItem布局一致 */}
      <div className="drag-handle-spacer"></div>
      
      {/* 层级控制 - 留出箭头位置以确保对齐 */}
      <div className="task-hierarchy-controls">
        <div className="hierarchy-spacer"></div>
      </div>
      
      <div className="task-checkbox">
        <div className="add-checkbox"></div>
      </div>
      
      <div className="task-content">
        <form onSubmit={handleSubmit} className="task-input-form">
          <input
            ref={inputRef}
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={handleKeyDown}
            onBlur={handleBlur}
            placeholder=""
            className="task-title-input"
            disabled={isLoading}
          />
        </form>
      </div>
    </div>
  )
}