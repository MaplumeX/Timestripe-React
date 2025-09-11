import React, { useMemo, memo } from 'react'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { useData } from '../../contexts/DataContext'
import { useSettings } from '../../contexts/SettingsContext'
import { TaskInput } from '../common/TaskInput'
import { TaskItem } from '../task/TaskItem'
import { SortableTaskItem } from '../common/SortableTaskItem'
import { ColumnSortMenu } from '../common/ColumnSortMenu'
import { ViewNavigation } from '../common/ViewNavigation'
import { useSortState } from '../../hooks/useSortState'
import { formatYear } from '../../utils/dateUtils'
import { matchesTimeContext } from '../../utils/taskTimeUtils'
import { sortTasksByField, SortType, SortDirection } from '../../utils/taskSorting'

interface YearColumnProps {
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
  // 预排序的任务数据（由父组件传递）
  tasks?: any[]  // 如果传递了tasks，优先使用；否则使用内部数据
}

export const YearColumn: React.FC<YearColumnProps> = memo(({ 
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
  tasks: externalTasks  // 接收外部传递的任务数据
}) => {
  const { yearTasks } = useData()
  const { dateDisplayMode } = useSettings()
  
  // 使用排序状态管理Hook
  const { currentSortType, currentSortDirection, handleSortChange } = useSortState({
    externalSortType,
    externalSortDirection,
    externalOnSortChange,
    defaultSortType: 'createdAt',
    defaultSortDirection: 'asc'
  })
  
  // Use referenceDate if provided, otherwise use current year
  const baseDate = referenceDate || new Date()
  const year = baseDate.getFullYear()
  const yearStart = new Date(year, 0, 1)
  
  // 根据当前年过滤任务（如果有外部tasks，优先使用；否则使用内部数据）
  const tasksForYear = useMemo(() => {
    // 如果有外部传递的任务数据，直接使用（已经过滤和排序）
    if (externalTasks) {
      return externalTasks
    }
    
    // 否则使用内部数据并过滤（后备方案，用于独立使用YearColumn时）
    return yearTasks.filter(task => {
      // 只显示根任务（没有父任务的任务），子任务通过TaskItem递归渲染
      if (task.parentId) return false
      
      // 使用新的时间匹配逻辑
      return matchesTimeContext(task, baseDate, 'year')
    })
  }, [yearTasks, baseDate, externalTasks])
  
  // 仅在没有外部排序控制时才应用排序（保持向后兼容）
  const sortedTasks = useMemo(() => {
    // 如果有外部传递的任务数据，说明父组件已经处理了排序，直接使用
    if (externalTasks) {
      return tasksForYear
    }
    // 否则使用内部排序（单独使用YearColumn时的后备方案）
    return sortTasksByField(tasksForYear, currentSortType, currentSortDirection)
  }, [tasksForYear, currentSortType, currentSortDirection, externalTasks])

  // 任务ID列表（为 SortableContext 缓存）
  const taskIds = useMemo(() => {
    return sortedTasks.map(task => task.id)
  }, [sortedTasks])

  // 设置可拖放区域
  const { setNodeRef } = useDroppable({
    id: containerId || 'year-default',
  })

  const defaultTitle = formatYear(baseDate, dateDisplayMode)

  return (
    <div className={`time-column ${className} ${onPrev && onToday && onNext ? 'year-column-with-navigation' : ''}`}>
      <div className="column-header">
        <div className="column-title">
          <h3>{title || defaultTitle}</h3>
          <span className="date-range">&nbsp;</span>
        </div>
        <ColumnSortMenu
          currentSort={currentSortType}
          currentDirection={currentSortDirection}
          onSortChange={handleSortChange}
          className="year-column-sort"
        />
      </div>
      <div className="column-content">
        <SortableContext 
          id={containerId || 'year-default'}
          items={taskIds}
          strategy={verticalListSortingStrategy}
        >
          <div ref={setNodeRef}>
            {sortedTasks.map((task) => (
              <SortableTaskItem key={task.id} id={task.id}>
                <TaskItem 
                  task={task} 
                  onTaskUpdated={() => {
                    // Force refresh of tasks for this year
                  }}
                  showDate={false}
                />
              </SortableTaskItem>
            ))}
          </div>
        </SortableContext>
        <TaskInput 
          placeholder="Add..."
          defaultDate={yearStart}
          horizon="years"
          onTaskCreated={() => {
            // Force refresh of tasks for this year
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
          className="year-column-navigation"
        />
      )}
    </div>
  )
})

// 设置组件名称以便调试
YearColumn.displayName = 'YearColumn'
