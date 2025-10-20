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
  sortType?: SortType
  sortDirection?: SortDirection
  onSortChange?: (sortType: SortType, direction: SortDirection) => void
  goals?: any[]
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
  goals: externalGoals
}) => {
  const { dayGoals: allDayGoals } = useData()
  const { dateDisplayMode } = useSettings()
  
  const { currentSortType, currentSortDirection, handleSortChange } = useSortState({
    externalSortType,
    externalSortDirection,
    externalOnSortChange,
    defaultSortType: 'createdAt',
    defaultSortDirection: 'asc'
  })
  
  const displayDate = referenceDate || new Date()
  const normalizedDate = new Date(displayDate)
  normalizedDate.setHours(0, 0, 0, 0)
  
  const dayGoals = useMemo(() => {
    if (externalGoals) {
      return externalGoals
    }
    
    return allDayGoals.filter(goal => {
      if (goal.parentId) return false
      
      return matchesTimeContext(goal, normalizedDate, 'day')
    })
  }, [allDayGoals, normalizedDate, externalGoals])
  
  const sortedGoals = useMemo(() => {
    if (externalGoals) {
      return dayGoals
    }
    
    return sortGoalsByField(dayGoals, currentSortType, currentSortDirection)
  }, [dayGoals, currentSortType, currentSortDirection, externalGoals])
  
  const goalIds = useMemo(() => {
    return sortedGoals.map(goal => goal.id)
  }, [sortedGoals])
  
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

DayColumn.displayName = 'DayColumn'
