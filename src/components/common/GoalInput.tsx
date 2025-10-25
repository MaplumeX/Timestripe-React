import React, { useState, useRef, useEffect } from 'react'
import { useData } from '../../contexts/DataContext'

interface GoalInputProps {
  onGoalCreated?: () => void
  placeholder?: string
  defaultDate?: Date
  className?: string
  horizon?: 'days' | 'weeks' | 'months' | 'years'
  parentGoalId?: string  // 用于创建子目标
  level?: number         // 层级深度
  autoExpand?: boolean   // 是否自动展开输入框
}

export const GoalInput: React.FC<GoalInputProps> = ({
  onGoalCreated,
  placeholder = "Add a goal...",
  defaultDate: _defaultDate,
  className = "",
  horizon = 'days',
  parentGoalId,
  level = 0,
  autoExpand = false
}) => {
  const [isExpanded, setIsExpanded] = useState(autoExpand)
  const [title, setTitle] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  
  const { createDayGoal, createWeekGoal, createMonthGoal, createYearGoal, createSubGoal } = useData()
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
      const goalData = {
        title: title.trim(),
        description: undefined,
        completed: false,
        childrenIds: [],
        level: 0,
        sortOrder: 0, // 临时设置，DataService会自动重新计算正确值
        defaultDate: _defaultDate || new Date() // 传递defaultDate给DataContext方法
      }

      // 如果有父目标ID，创建子目标
      if (parentGoalId) {
        await createSubGoal(parentGoalId, {
          ...goalData,
          horizon
        })
      } else {
        // 否则根据horizon创建根目标
        switch (horizon) {
          case 'days':
            await createDayGoal({ ...goalData, horizon: 'days' as const })
            break
          case 'weeks':
            await createWeekGoal({ ...goalData, horizon: 'weeks' as const })
            break
          case 'months':
            await createMonthGoal({ ...goalData, horizon: 'months' as const })
            break
          case 'years':
            await createYearGoal({ ...goalData, horizon: 'years' as const })
            break
        }
      }

      // Reset form
      setTitle('')
      
      if (keepOpen) {
        // Keep isExpanded as true to allow continuous goal input
        setIsExpanded(true)
        // Auto-focus back to title input for next goal
        setTimeout(() => {
          if (inputRef.current) {
            inputRef.current.focus()
          }
        }, 50)
      }
      
      onGoalCreated?.()
    } catch (error) {
      console.error('Failed to create goal:', error)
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
    // If there's content, submit the goal when losing focus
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
        className={`c-goal-input c-goal-input--compact ${className}`}
        style={{ marginLeft: `${level * 20}px` }}
      >
        <div 
          className="c-goal-input__trigger"
          onClick={() => setIsExpanded(true)}
        >
          {/* 拖拽句柄占位空间 - 保持与GoalItem布局一致 */}
          <div className="c-goal__drag-spacer"></div>
          
          {/* 层级控制 - 留出箭头位置以确保对齐 */}
          <div className="c-goal__hierarchy">
            <div className="c-goal__hierarchy-spacer"></div>
          </div>
          <div className="c-goal-input__checkbox-add"></div>
          <span className="c-goal-input__placeholder">{placeholder}</span>
        </div>
      </div>
    )
  }

  return (
    <div 
      className={`c-goal c-goal--input-active c-goal-input ${className}`}
      style={{ marginLeft: `${level * 20}px` }}
    >
      {/* 拖拽句柄占位空间 - 保持与GoalItem布局一致 */}
      <div className="c-goal__drag-spacer"></div>
      
      {/* 层级控制 - 留出箭头位置以确保对齐 */}
      <div className="c-goal__hierarchy">
        <div className="c-goal__hierarchy-spacer"></div>
      </div>
      
      <div className="c-goal__checkbox">
        <div className="c-goal-input__checkbox-add"></div>
      </div>
      
      <div className="c-goal__content">
        <form onSubmit={handleSubmit} className="c-goal-input__form">
          <input
            ref={inputRef}
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={handleKeyDown}
            onBlur={handleBlur}
            placeholder=""
            className="c-goal-input__title"
            disabled={isLoading}
          />
        </form>
      </div>
    </div>
  )
}
