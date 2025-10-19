import React, { useMemo, memo } from 'react'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { useData } from '../../contexts/DataContext'
import { useSettings } from '../../contexts/SettingsContext'
import { GoalInput } from '../common/GoalInput'
import { GoalItem } from '../goal/GoalItem'
import { SortableGoalItem } from '../common/SortableGoalItem'
import { ColumnSortMenu } from '../common/ColumnSortMenu'
import { ViewNavigation } from '../common/ViewNavigation'
import { useSortState } from '../../hooks/useSortState'
import { formatDay, formatMonth } from '../../utils/dateUtils'
import { matchesTimeContext } from '../../utils/goalTimeUtils'
import { sortGoalsByField, SortType, SortDirection } from '../../utils/goalSorting'

interface DayColumnProps {
  referenceDate?: Date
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
  // 预排序的目标数据（由父组件传递）
  goals?: any[]  // 如果传递了goals，优先使用；否则使用内部数据
}

export const DayColumn: React.FC<DayColumnProps> = memo(({ 
  referenceDate, 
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
  goals: externalGoals  // 接收外部传递的目标数据
}) => {
  const { dayGoals: allDayGoals } = useData()
  const { dateDisplayMode } = useSettings()
  
  // 使用排序状态管理Hook
  const { currentSortType, currentSortDirection, handleSortChange } = useSortState({
    externalSortType,
    externalSortDirection,
    externalOnSortChange,
    defaultSortType: 'createdAt',
    defaultSortDirection: 'asc'
  })
  
  // Use referenceDate if provided, otherwise use today
  const displayDate = referenceDate || new Date()
  const normalizedDate = new Date(displayDate)
  normalizedDate.setHours(0, 0, 0, 0)
  
  // 按当前日期过滤目标（如果有外部goals，优先使用；否则使用内部数据）
  const dayGoals = useMemo(() => {
    // 如果有外部传递的目标数据，直接使用（已经过滤和排序）
    if (externalGoals) {
      return externalGoals
    }
    
    // 否则使用内部数据并过滤（后备方案，用于独立使用DayColumn时）
    return allDayGoals.filter(goal => {
      // 只显示根目标（没有父目标的目标），子目标通过GoalItem递归渲染
      if (goal.parentId) return false
      
      // 使用新的时间匹配逻辑
      return matchesTimeContext(goal, normalizedDate, 'day')
    })
  }, [allDayGoals, normalizedDate, externalGoals])
  
  // 仅在没有外部排序控制时才应用排序（保持向后兼容）
  const sortedGoals = useMemo(() => {
    // 如果有外部传递的目标数据，说明父组件已经处理了排序，直接使用
    if (externalGoals) {
      return dayGoals
    }
    // 否则使用内部排序（单独使用DayColumn时的后备方案）
    return sortGoalsByField(dayGoals, currentSortType, currentSortDirection)
  }, [dayGoals, currentSortType, currentSortDirection, externalGoals])

  // 目标ID列表（为 SortableContext 缓存）
  const goalIds = useMemo(() => {
    return sortedGoals.map(goal => goal.id)
  }, [sortedGoals])

  // 设置可拖放区域
  const { setNodeRef } = useDroppable({
    id: containerId || 'day-default',
  })

  return (
    <div className={`time-column ${className} ${onPrev && onToday && onNext ? 'day-column-with-navigation' : ''}`}>
      <div className="column-header">
        <div className="column-title">
          <h3>{formatDay(displayDate, dateDisplayMode)}</h3>
          <span className="date">{formatMonth(displayDate, dateDisplayMode)} {displayDate.getDate()}</span>
        </div>
        <div className="column-header-actions">
          <ColumnSortMenu
            currentSort={currentSortType}
            currentDirection={currentSortDirection}
            onSortChange={handleSortChange}
            className="day-column-sort"
          />
        </div>
      </div>
      <div className="column-content">
        <SortableContext 
          id={containerId || 'day-default'}
          items={goalIds}
          strategy={verticalListSortingStrategy}
        >
          <div ref={setNodeRef}>
            {sortedGoals.map((goal) => (
              <SortableGoalItem key={goal.id} id={goal.id}>
                <GoalItem 
                  goal={goal} 
                  onGoalUpdated={() => {
                    // Force refresh of goals for today
                  }}
                  showDate={false}
                />
              </SortableGoalItem>
            ))}
          </div>
        </SortableContext>
        <GoalInput 
          placeholder="Add..."
          defaultDate={displayDate}
          horizon="days"
          onGoalCreated={() => {
            // Force refresh of goals for this day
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
          className="day-column-navigation"
        />
      )}
    </div>
  )
})

// 设置组件名称以便调试
DayColumn.displayName = 'DayColumn'