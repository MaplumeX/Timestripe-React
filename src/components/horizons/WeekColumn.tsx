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
import { formatMonth } from '../../utils/dateUtils'
import { matchesTimeContext, getWeekStart, getWeekNumber } from '../../utils/goalTimeUtils'
import { sortGoalsByField, SortType, SortDirection } from '../../utils/goalSorting'

interface WeekColumnProps {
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
  // 预排序的目标数据（由父组件传递）
  goals?: any[]  // 如果传递了goals，优先使用；否则使用内部数据
}

export const WeekColumn: React.FC<WeekColumnProps> = memo(({ 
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
  goals: externalGoals  // 接收外部传递的目标数据
}) => {
  const { weekGoals } = useData()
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
  const baseDate = referenceDate || new Date()
  const startOfWeek = getWeekStart(baseDate)
  const endOfWeek = new Date(startOfWeek)
  endOfWeek.setDate(startOfWeek.getDate() + 6)
  endOfWeek.setHours(23, 59, 59, 999)
  
  // 根据当前周过滤目标（如果有外部goals，优先使用；否则使用内部数据）
  const goalsForWeek = useMemo(() => {
    // 如果有外部传递的目标数据，直接使用（已经过滤和排序）
    if (externalGoals) {
      return externalGoals
    }
    
    // 否则使用内部数据并过滤（后备方案，用于独立使用WeekColumn时）
    return weekGoals.filter(goal => {
      // 只显示根目标（没有父目标的目标），子目标通过GoalItem递归渲染
      if (goal.parentId) return false
      
      // 使用新的时间匹配逻辑
      return matchesTimeContext(goal, baseDate, 'week')
    })
  }, [weekGoals, baseDate, externalGoals])
  
  // 仅在没有外部排序控制时才应用排序（保持向后兼容）
  const sortedGoals = useMemo(() => {
    // 如果有外部传递的目标数据，说明父组件已经处理了排序，直接使用
    if (externalGoals) {
      return goalsForWeek
    }
    // 否则使用内部排序（单独使用WeekColumn时的后备方案）
    return sortGoalsByField(goalsForWeek, currentSortType, currentSortDirection)
  }, [goalsForWeek, currentSortType, currentSortDirection, externalGoals])

  // 目标ID列表（为 SortableContext 缓存）
  const goalIds = useMemo(() => {
    return sortedGoals.map(goal => goal.id)
  }, [sortedGoals])

  // 设置可拖放区域
  const { setNodeRef } = useDroppable({
    id: containerId || 'week-default',
  })

  const weekNumber = getWeekNumber(startOfWeek)
  const defaultTitle = `W${weekNumber}, ${baseDate.getFullYear()}`

  return (
    <div className={`time-column ${className} ${onPrev && onToday && onNext ? 'week-column-with-navigation' : ''}`}>
      <div className="column-header">
        <div className="column-title">
          <h3>{title || defaultTitle}</h3>
          <span className="date-range">
            {formatMonth(startOfWeek, dateDisplayMode)} {startOfWeek.getDate()} – {formatMonth(endOfWeek, dateDisplayMode)} {endOfWeek.getDate()}
          </span>
        </div>
        <div className="column-header-actions">
          <ColumnSortMenu
            currentSort={currentSortType}
            currentDirection={currentSortDirection}
            onSortChange={handleSortChange}
            className="week-column-sort"
          />
        </div>
      </div>
      <div className="column-content">
        <SortableContext 
          id={containerId || 'week-default'}
          items={goalIds}
          strategy={verticalListSortingStrategy}
        >
          <div ref={setNodeRef}>
            {sortedGoals.map((goal) => (
              <SortableGoalItem key={goal.id} id={goal.id}>
                <GoalItem 
                  goal={goal} 
                  onGoalUpdated={() => {
                    // Force refresh of goals for this week
                  }}
                  showDate={false}
                />
              </SortableGoalItem>
            ))}
          </div>
        </SortableContext>
        <GoalInput 
          placeholder="Add..."
          defaultDate={startOfWeek}
          horizon="weeks"
          onGoalCreated={() => {
            // Force refresh of goals for this week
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
          className="week-column-navigation"
        />
      )}
    </div>
  )
})

// 设置组件名称以便调试
WeekColumn.displayName = 'WeekColumn'