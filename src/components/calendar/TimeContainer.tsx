import React, { useMemo, memo } from 'react'
import './TimeContainer.unified.css'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { useData } from '../../contexts/DataContext'
import { Task, TimeType, SortType, SortDirection } from '../../types'
import { TaskInput } from '../common/TaskInput'
import { TaskItem } from '../task/TaskItem'
import { SortableTaskItem } from '../common/SortableTaskItem'
import { ColumnSortMenu } from '../common/ColumnSortMenu'
import { useSortState } from '../../hooks/useSortState'
import { matchesTimeContext, getWeekNumber } from '../../utils/taskTimeUtils'
import { sortTasksByField } from '../../utils/taskSorting'

// 移除本地类型定义，使用统一类型系统
// export type TimeType = 'day' | 'week' -- 已移至types/index.ts

interface TimeContainerProps {
  // 基础时间属性
  timeType: TimeType
  date: Date
  containerId: string
  tasks: Task[]
  
  // 日期模式特有属性
  isCurrentMonth?: boolean
  isToday?: boolean
  isSelected?: boolean
  onClick?: () => void
  
  // 周模式特有属性  
  weekNumber?: number
  title?: string
  
  // 排序相关props
  sortType?: SortType
  sortDirection?: SortDirection
  onSortChange?: (sortType: SortType, direction: SortDirection) => void
  
  // 配置相关props
  className?: string
  showSortMenu?: boolean
  placeholder?: string
}

/**
 * 统一的时间容器组件 - 重构版本
 * 
 * 职责：
 * - 支持day和week两种时间类型的统一容器
 * - 集成完整的任务管理功能（排序、拖拽、任务输入）
 * - 保持网格布局的视觉效果
 * - 提供外部控制和内部自治双模式
 * 
 * 架构设计：
 * - 统一Column模式：参考Horizon模块的Column组件设计
 * - 双模式数据处理：支持外部数据注入和内部数据过滤
 * - 性能优化：使用React.memo和useMemo优化渲染
 */
export const TimeContainer: React.FC<TimeContainerProps> = memo(({
  timeType,
  date,
  containerId,
  tasks: externalTasks,
  
  // 日期模式属性
  isCurrentMonth = true,
  isToday = false,
  isSelected = false,
  onClick,
  
  // 周模式属性
  weekNumber,
  title,
  
  // 排序相关props
  sortType: externalSortType,
  sortDirection: externalSortDirection,
  onSortChange: externalOnSortChange,
  
  // 配置相关props
  className = '',
  showSortMenu = false,
  placeholder
}) => {
  const { dayTasks: allDayTasks, weekTasks: allWeekTasks } = useData()
  
  // 使用排序状态管理Hook
  const { currentSortType, currentSortDirection, handleSortChange } = useSortState({
    externalSortType,
    externalSortDirection,
    externalOnSortChange,
    defaultSortType: 'createdAt',
    defaultSortDirection: 'asc'
  })
  
  // 根据时间类型获取对应的数据源
  const allTasks = timeType === 'day' ? allDayTasks : allWeekTasks
  
  // 根据时间类型获取时间上下文
  const timeContext = timeType === 'day' ? 'day' : 'week'
  
  // 根据时间类型获取horizon
  const horizon = timeType === 'day' ? 'days' : 'weeks'
  
  // 根据时间类型获取默认占位符
  const defaultPlaceholder = timeType === 'day' ? "Add task..." : "Add weekly goal..."
  
  // 判断是否为当前时间段（day模式使用isToday，week模式需要计算）
  const isCurrentTimePeriod = useMemo(() => {
    if (timeType === 'day') {
      return isToday
    } else {
      // week模式：计算是否为当前周
      const today = new Date()
      const currentWeekNumber = getWeekNumber(today)
      const currentYear = today.getFullYear()
      const dateYear = date.getFullYear()
      const calculatedWeekNumber = weekNumber || getWeekNumber(date)
      
      return currentWeekNumber === calculatedWeekNumber && currentYear === dateYear
    }
  }, [timeType, isToday, weekNumber, date])
  
  // 使用外部传递的任务数据，或者使用内部数据并过滤（后备方案）
  const finalTasks = useMemo(() => {
    if (externalTasks) {
      // 如果有外部传递的任务数据，直接使用（已经排序）
      return externalTasks
    }
    
    // 否则使用内部数据并过滤（后备方案，用于独立使用TimeContainer时）
    const filteredTasks = allTasks.filter(task => {
      // 只显示根任务（没有父任务的任务），子任务通过TaskItem递归渲染
      if (task.parentId) return false
      
      // 使用时间匹配逻辑
      return matchesTimeContext(task, date, timeContext)
    })
    
    // 对内部数据应用排序
    return sortTasksByField(filteredTasks, currentSortType, currentSortDirection)
  }, [allTasks, date, timeContext, externalTasks, currentSortType, currentSortDirection])

  // 任务ID列表（为SortableContext缓存）
  const taskIds = useMemo(() => {
    return finalTasks.map(task => task.id)
  }, [finalTasks])
  
  // 设置可拖放区域
  const { setNodeRef } = useDroppable({
    id: containerId,
  })

  // 生成容器样式类名
  const containerClassName = useMemo(() => {
    const baseClasses = [
      'time-container',
      className,
    ]
    
    if (timeType === 'day') {
      baseClasses.push(
        'time-container--day',
        'day-cell',
        isCurrentMonth ? 'current-month' : 'other-month',
        isToday ? 'today' : '',
        isSelected ? 'selected' : '',
        finalTasks.length > 0 ? 'has-tasks' : ''
      )
    } else {
      baseClasses.push(
        'time-container--week',
        'week-indicator',
        isCurrentTimePeriod ? 'current-week-indicator' : ''
      )
    }
    
    return baseClasses.filter(Boolean).join(' ')
  }, [timeType, className, isCurrentMonth, isToday, isSelected, finalTasks.length, isCurrentTimePeriod])
  
  // 生成时间标识内容
  const renderTimeHeader = () => {
    if (timeType === 'day') {
      return (
        <div className="time-header day-header">
          <span className="time-label day-number">{date.getDate()}</span>
          {showSortMenu && (
            <ColumnSortMenu
              currentSort={externalSortType || currentSortType}
              currentDirection={externalSortDirection || currentSortDirection}
              onSortChange={externalOnSortChange || handleSortChange}
              className="time-sort day-cell-sort"
              compact={true}
            />
          )}
        </div>
      )
    } else {
      const calculatedWeekNumber = weekNumber || getWeekNumber(date)
      return (
        <div className="time-header week-info">
          <div className={`time-label week-label ${isCurrentTimePeriod ? 'current-week' : ''}`}>
            {title || `W${calculatedWeekNumber}`}
          </div>
          {showSortMenu && (
            <ColumnSortMenu
              currentSort={externalSortType || currentSortType}
              currentDirection={externalSortDirection || currentSortDirection}
              onSortChange={externalOnSortChange || handleSortChange}
              className="time-sort week-indicator-sort"
              compact={true}
            />
          )}
        </div>
      )
    }
  }
  
  // 生成任务容器内容
  const renderTasksContainer = () => {
    const tasksClassName = timeType === 'day' 
      ? 'time-tasks day-tasks' 
      : 'time-tasks week-tasks'
    const inputContainerClassName = timeType === 'day' 
      ? 'time-task-input-container day-task-input-container' 
      : 'time-task-input-container week-task-input-container'
    
    return (
      <div className={tasksClassName}>
        {finalTasks.length > 0 ? (
          <SortableContext 
            id={containerId}
            items={taskIds}
            strategy={verticalListSortingStrategy}
          >
            <div ref={setNodeRef}>
              {finalTasks.map((task) => (
                <SortableTaskItem key={task.id} id={task.id}>
                  <TaskItem 
                    task={task}
                    showDate={false}
                    onTaskUpdated={() => {
                      // Task will be automatically refreshed via data context
                    }}
                  />
                </SortableTaskItem>
              ))}
            </div>
          </SortableContext>
        ) : null}
        
        {/* 添加任务输入框 - 保留位置空间，hover时显示内容 */}
        <div className={inputContainerClassName}>
          <TaskInput 
            placeholder={placeholder || defaultPlaceholder}
            horizon={horizon}
            defaultDate={date}
            onTaskCreated={() => {
              // Task will be automatically refreshed via data context
            }}
            className="hover-show-input task-input--compact"
          />
        </div>
      </div>
    )
  }

  return (
    <div className={containerClassName} onClick={onClick}>
      {renderTimeHeader()}
      {renderTasksContainer()}
    </div>
  )
})

// 设置组件名称以便调试
TimeContainer.displayName = 'TimeContainer'
