import React, { useMemo, memo } from 'react'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Task, TimeType, SortType, SortDirection } from '../../types'
import { TaskInput } from '../common/TaskInput'
import { TaskItem } from '../task/TaskItem'
import { SortableTaskItem } from '../common/SortableTaskItem'
import { ColumnSortMenu } from '../common/ColumnSortMenu'
import { getWeekNumber } from '../../utils/taskTimeUtils'

// 移除本地类型定义，使用统一类型系统
// export type TimeType = 'day' | 'week' -- 已移至types/index.ts

interface TimeContainerProps {
  // 基础时间属性
  timeType: TimeType
  date: Date
  containerId: string
  tasks: Task[]  // 直接传入已排序的任务数据
  
  // 日期模式特有属性
  isCurrentMonth?: boolean
  isToday?: boolean
  isSelected?: boolean
  onClick?: () => void
  
  // 周模式特有属性  
  weekNumber?: number
  title?: string
  
  // 排序相关props - 仅用于UI显示和事件传递
  sortType?: SortType
  sortDirection?: SortDirection
  onSortChange?: (sortType: SortType, direction: SortDirection) => void
  
  // 配置相关props
  className?: string
  showSortMenu?: boolean
  placeholder?: string
}

/**
 * 统一的时间容器组件 - 重构版本 v2.0
 * 
 * 职责（简化后）：
 * - 支持day和week两种时间类型的统一UI容器
 * - 仅负责UI渲染和事件传递，不再处理数据转换和排序逻辑
 * - 接收已处理的任务数据和排序状态，直接渲染
 * - 保持网格布局的视觉效果
 * 
 * 重构变更：
 * - 移除内部排序逻辑和useSortState
 * - 移除内部数据过滤和转换
 * - 移除useData依赖，不再直接访问全局数据
 * - 简化为纯展示UI组件，提高可复用性和可测试性
 * 
 * 架构设计：
 * - 纯粹UI组件模式：数据从Prop进，事件向上传递
 * - 与数据层完全解耦，不关心数据来源和处理
 * - 支持外部控制和内部自治双模式（只保留外部控制模式）
 */
export const TimeContainer: React.FC<TimeContainerProps> = memo(({
  timeType,
  date,
  containerId,
  tasks: externalTasks,  // 重命名以明确表示这是外部传入的已处理数据
  
  // 日期模式属性
  isCurrentMonth = true,
  isToday = false,
  isSelected = false,
  onClick,
  
  // 周模式属性
  weekNumber,
  title,
  
  // 排序相关props - 仅用于UI显示
  sortType = 'createdAt',
  sortDirection = 'asc',
  onSortChange,
  
  // 配置相关props
  className = '',
  showSortMenu = false,
  placeholder
}) => {
  // 根据时间类型获取horizon
  const horizon = timeType === 'day' ? 'days' : 'weeks'
  
  // 根据时间类型获取默认占位符
  const defaultPlaceholder = timeType === 'day' ? "Add task..." : "Add weekly goal..."
  
  // 直接使用外部传入的已排序任务数据，不再处理数据过滤和排序
  const finalTasks = externalTasks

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
              currentSort={sortType}
              currentDirection={sortDirection}
              onSortChange={onSortChange || (() => {})}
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
              currentSort={sortType}
              currentDirection={sortDirection}
              onSortChange={onSortChange || (() => {})}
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
