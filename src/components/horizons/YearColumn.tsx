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
import { formatYear } from '../../utils/dateUtils'
import { matchesTimeContext } from '../../utils/goalTimeUtils'
import { sortGoalsByField, SortType, SortDirection } from '../../utils/goalSorting'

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
  sortType?: SortType
  sortDirection?: SortDirection
  onSortChange?: (sortType: SortType, direction: SortDirection) => void
  goals?: any[]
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
  goals: externalGoals
}) => {
  const { yearGoals } = useData()
  const { dateDisplayMode } = useSettings()
  
  const { currentSortType, currentSortDirection, handleSortChange } = useSortState({
    externalSortType,
    externalSortDirection,
    externalOnSortChange,
    defaultSortType: 'createdAt',
    defaultSortDirection: 'asc'
  })
  
  const baseDate = referenceDate || new Date()
  const year = baseDate.getFullYear()
  const yearStart = new Date(year, 0, 1)
  
  const goalsForYear = useMemo(() => {
    if (externalGoals) {
      return externalGoals
    }
    
    return yearGoals.filter(goal => {
      if (goal.parentId) return false
      
      return matchesTimeContext(goal, baseDate, 'year')
    })
  }, [yearGoals, baseDate, externalGoals])
  
  const sortedGoals = useMemo(() => {
    if (externalGoals) {
      return goalsForYear
    }
    
    return sortGoalsByField(goalsForYear, currentSortType, currentSortDirection)
  }, [goalsForYear, currentSortType, currentSortDirection, externalGoals])
  
  const goalIds = useMemo(() => {
    return sortedGoals.map(goal => goal.id)
  }, [sortedGoals])
  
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
        <div className="column-header-actions">
          <ColumnSortMenu
            currentSort={currentSortType}
            currentDirection={currentSortDirection}
            onSortChange={handleSortChange}
            className="year-column-sort"
          />
        </div>
      </div>
      <div className="column-content">
        <SortableContext 
          id={containerId || 'year-default'}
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
          defaultDate={yearStart}
          horizon="years"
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
          className="year-column-navigation"
        />
      )}
    </div>
  )
})

YearColumn.displayName = 'YearColumn'
