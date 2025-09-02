import React, { useState, useMemo } from 'react'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { useData } from '../../contexts/DataContext'
import { useSettings } from '../../contexts/SettingsContext'
import { TaskInput } from '../common/TaskInput'
import { TaskItem } from '../task/TaskItem'
import { SortableTaskItem } from '../common/SortableTaskItem'
import { ColumnSortMenu } from '../common/ColumnSortMenu'
import { ViewNavigation } from '../common/ViewNavigation'
import { formatMonth, formatYear } from '../../utils/dateUtils'
import { matchesTimeContext } from '../../utils/taskTimeUtils'
import { sortTasksByField, SortType, SortDirection } from '../../utils/taskSorting'

interface MonthColumnProps {
  referenceDate?: Date
  title?: string
  className?: string
  containerId?: string
  onPrev?: () => void
  onToday?: () => void
  onNext?: () => void
  prevDisabled?: boolean
  nextDisabled?: boolean
  todayDisabled?: boolean
  // 排序相关props
  sortType?: SortType
  sortDirection?: SortDirection
  onSortChange?: (sortType: SortType, direction: SortDirection) => void
  onManualSort?: () => void
  // 预排序的任务数据（由父组件传递）
  tasks?: any[]  // 如果传递了tasks，优先使用；否则使用内部数据
}

export const MonthColumn: React.FC<MonthColumnProps> = ({ 
  referenceDate, 
  title,
  className = '',
  containerId,
  onPrev,
  onToday,
  onNext,
  prevDisabled = false,
  nextDisabled = false,
  todayDisabled = false,
  sortType: externalSortType,
  sortDirection: externalSortDirection,
  onSortChange: externalOnSortChange,
  onManualSort,
  tasks: externalTasks  // 接收外部传递的任务数据
}) => {
  const { monthTasks } = useData()
  const { dateDisplayMode } = useSettings()
  
  // 内部排序状态（当没有外部控制时使用）
  const [internalSortType, setInternalSortType] = useState<SortType>('createdAt')
  const [internalSortDirection, setInternalSortDirection] = useState<SortDirection>('asc')
  
  // 使用外部排序状态或内部状态
  const currentSortType = externalSortType || internalSortType
  const currentSortDirection = externalSortDirection || internalSortDirection
  
  const handleSortChange = externalOnSortChange || ((sortType: SortType, direction: SortDirection) => {
    setInternalSortType(sortType)
    setInternalSortDirection(direction)
  })
  
  // Use referenceDate if provided, otherwise use today
  const baseDate = referenceDate || new Date()
  const startOfMonth = new Date(baseDate.getFullYear(), baseDate.getMonth(), 1)
  
  // 根据当前月过滤任务（如果有外部tasks，优先使用；否则使用内部数据）
  const tasksForMonth = useMemo(() => {
    // 如果有外部传递的任务数据，直接使用（已经过滤和排序）
    if (externalTasks) {
      return externalTasks
    }
    
    // 否则使用内部数据并过滤（后备方案，用于独立使用MonthColumn时）
    return monthTasks.filter(task => {
      // 只显示根任务（没有父任务的任务），子任务通过TaskItem递归渲染
      if (task.parentId) return false
      
      // 使用新的时间匹配逻辑
      return matchesTimeContext(task, baseDate, 'month')
    })
  }, [monthTasks, baseDate, externalTasks])
  
  // 仅在没有外部排序控制时才应用排序（保持向后兼容）
  const sortedTasks = useMemo(() => {
    // 如果有外部传递的任务数据，说明父组件已经处理了排序，直接使用
    if (externalTasks) {
      return tasksForMonth
    }
    // 否则使用内部排序（单独使用MonthColumn时的后备方案）
    return sortTasksByField(tasksForMonth, currentSortType, currentSortDirection)
  }, [tasksForMonth, currentSortType, currentSortDirection, externalTasks])

  // 设置可拖放区域
  const { setNodeRef } = useDroppable({
    id: containerId || 'month-default',
  })

  const monthName = formatMonth(baseDate, dateDisplayMode)
  const year = formatYear(baseDate, dateDisplayMode)
  const defaultTitle = monthName

  return (
    <div className={`time-column ${className} ${onPrev && onToday && onNext ? 'month-column-with-navigation' : ''}`}>
      <div className="column-header">
        <div className="column-title">
          <h3>{title || defaultTitle}</h3>
          <span className="date-range">
            {year}
          </span>
        </div>
        <ColumnSortMenu
          currentSort={currentSortType}
          currentDirection={currentSortDirection}
          onSortChange={handleSortChange}
          className="month-column-sort"
        />
      </div>
      <div className="column-content">
        <SortableContext 
          id={containerId || 'month-default'}
          items={sortedTasks.map(task => task.id)}
          strategy={verticalListSortingStrategy}
        >
          <div ref={setNodeRef}>
            {sortedTasks.map((task) => (
              <SortableTaskItem key={task.id} id={task.id}>
                <TaskItem 
                  task={task} 
                  onTaskUpdated={() => {
                    // Force refresh of tasks for this month
                  }}
                  showDate={false}
                />
              </SortableTaskItem>
            ))}
          </div>
        </SortableContext>
        <TaskInput 
          placeholder="Add..."
          defaultDate={startOfMonth}
          horizon="months"
          onTaskCreated={() => {
            // Force refresh of tasks for this month
          }}
        />
      </div>
      {onPrev && onToday && onNext && (
        <ViewNavigation
          onPrev={onPrev}
          onToday={onToday}
          onNext={onNext}
          todayLabel="Today"
          prevDisabled={prevDisabled}
          nextDisabled={nextDisabled}
          todayDisabled={todayDisabled}
          className="month-column-navigation"
        />
      )}
    </div>
  )
}