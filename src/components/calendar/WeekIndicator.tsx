import React, { useMemo } from 'react'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { useData } from '../../contexts/DataContext'
import { Task } from '../../types'
import { TaskItem } from '../task/TaskItem'
import { SortableTaskItem } from '../common/SortableTaskItem'
import { TaskInput } from '../common/TaskInput'
import { ColumnSortMenu } from '../common/ColumnSortMenu'
import { useSortState } from '../../hooks/useSortState'
import { getWeekNumber, matchesTimeContext } from '../../utils/taskTimeUtils'
import { sortTasksByField, SortType, SortDirection } from '../../utils/taskSorting'

interface WeekIndicatorProps {
  weekNumber: number
  weekStartDate: Date
  containerId: string
  tasks: Task[]
  
  // 新增：完整容器特性
  title?: string          // 自定义标题
  className?: string
  sortType?: SortType
  sortDirection?: SortDirection
  onSortChange?: (sortType: SortType, direction: SortDirection) => void
  showSortMenu?: boolean
  placeholder?: string
}

/**
 * 周指示器组件 - 支持排序和数据注入的容器组件
 * 
 * 职责：
 * - 渲染周数标识和任务统计
 * - 显示周任务列表
 * - 支持拖拽功能
 * - 支持任务排序功能
 * - 支持外部数据注入，内部数据作为后备
 */
export const WeekIndicator: React.FC<WeekIndicatorProps> = ({
  weekNumber,
  weekStartDate,
  containerId,
  tasks: externalTasks,
  
  // 新增特性
  title,
  className = '',
  sortType: externalSortType,
  sortDirection: externalSortDirection,
  onSortChange: externalOnSortChange,
  showSortMenu = false,
  placeholder = "Add weekly goal..."
}) => {
  const { weekTasks: allWeekTasks } = useData()
  
  // 使用排序状态管理Hook
  const { currentSortType, currentSortDirection, handleSortChange } = useSortState({
    externalSortType,
    externalSortDirection,
    externalOnSortChange,
    defaultSortType: 'createdAt',
    defaultSortDirection: 'asc'
  })
  
  // 判断是否为当前周
  const isCurrentWeek = useMemo(() => {
    const today = new Date()
    const currentWeekNumber = getWeekNumber(today)
    const currentYear = today.getFullYear()
    const weekYear = weekStartDate.getFullYear()
    
    return currentWeekNumber === weekNumber && currentYear === weekYear
  }, [weekNumber, weekStartDate])

  // 使用外部传递的任务数据，否则使用内部数据并过滤（后备方案）
  const weekTasks = useMemo(() => {
    // 如果有外部传递的任务数据，直接使用（已经过滤和排序）
    if (externalTasks) {
      return externalTasks
    }
    
    // 否则使用内部数据并过滤（后备方案，用于独立使用WeekIndicator时）
    return allWeekTasks.filter(task => {
      // 只显示根任务（没有父任务的任务），子任务通过TaskItem递归渲染
      if (task.parentId) return false
      
      // 使用时间匹配逻辑
      return matchesTimeContext(task, weekStartDate, 'week')
    })
  }, [allWeekTasks, weekStartDate, externalTasks])
  
  // 仅在没有外部排序控制时才应用排序（保持向后兼容）
  const sortedTasks = useMemo(() => {
    // 如果有外部传递的任务数据，说明父组件已经处理了排序，直接使用
    if (externalTasks) {
      return weekTasks
    }
    // 否则使用内部排序（单独使用WeekIndicator时的后备方案）
    return sortTasksByField(weekTasks, currentSortType, currentSortDirection)
  }, [weekTasks, currentSortType, currentSortDirection, externalTasks])

  // 任务ID列表（为SortableContext缓存）
  const taskIds = useMemo(() => {
    return sortedTasks.map(task => task.id)
  }, [sortedTasks])
  
  // 设置可拖放区域
  const { setNodeRef } = useDroppable({
    id: containerId,
  })

  const weekIndicatorClassName = [
    'week-indicator',
    className,
    isCurrentWeek ? 'current-week-indicator' : ''
  ].filter(Boolean).join(' ')

  return (
    <div className={weekIndicatorClassName}>
      <div className="week-info">
        <div className={`week-label ${isCurrentWeek ? 'current-week' : ''}`}>
          {title || `W${weekNumber}`}
        </div>
        {showSortMenu && (
          <ColumnSortMenu
            currentSort={currentSortType}
            currentDirection={currentSortDirection}
            onSortChange={handleSortChange}
            className="week-indicator-sort"
            compact={true}
          />
        )}
      </div>
      
      {/* 显示周任务 */}
      <div className="week-tasks">
        {sortedTasks.length > 0 ? (
          <SortableContext 
            id={containerId}
            items={taskIds}
            strategy={verticalListSortingStrategy}
          >
            <div ref={setNodeRef}>
              {sortedTasks.map((task) => (
                <SortableTaskItem key={task.id} id={task.id}>
                  <div className="compact-task-item">
                    <TaskItem 
                      task={task}
                      showDate={false}
                    />
                  </div>
                </SortableTaskItem>
              ))}
            </div>
          </SortableContext>
        ) : null}
        
        {/* 添加周任务输入框 - 保留位置空间，hover时显示内容 */}
        <div className="week-task-input-container">
          <TaskInput 
            placeholder={placeholder}
            horizon="weeks"
            defaultDate={weekStartDate}
            onTaskCreated={() => {
              // Task will be automatically refreshed via data context
            }}
            className="hover-show-input task-input--compact"
          />
        </div>
      </div>
    </div>
  )
}
