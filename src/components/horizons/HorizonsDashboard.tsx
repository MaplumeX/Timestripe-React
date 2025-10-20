import React, { useState, useMemo, useCallback, useEffect } from 'react'
import {
  DndContext,
  closestCorners,
  useSensors,
  useSensor,
  PointerSensor,
  KeyboardSensor
} from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { useData } from '../../contexts/DataContext'
import { useSettings } from '../../contexts/SettingsContext'
import { ActiveView, Goal } from '../../types'
import { SortType } from '../../utils/goalSorting'
import { DayColumn } from './DayColumn'
import { WeekColumn } from './WeekColumn'
import { MonthColumn } from './MonthColumn'
import { YearColumn } from './YearColumn'
import { DaysView } from './DaysView'
import { WeeksView } from './WeeksView'
import { MonthsView } from './MonthsView'
import { YearsView } from './YearsView' 
import { GoalDragOverlay } from '../common/GoalDragOverlay'
import { generateContainerIds } from '../../utils/crossColumnDrag'
import { matchesTimeContext } from '../../utils/goalTimeUtils'
import { sortGoalsByField } from '../../utils/goalSorting'
import { useViewDragHandling } from '../../hooks/useViewDragHandling'
import { useHorizonsSortHandling } from '../../hooks/useHorizonsSortHandling'
import { TIME_NAVIGATION } from '../../constants/viewConstants'
import { applyGoalFilters } from '../../utils/goalFilters'
import { GoalFilterFab } from '../common/GoalFilterFab'
import { 
  addDaysWithBoundary, 
  addMonthsWithBoundary, 
  addYearsWithBoundary, 
  isDateAtMinBoundary, 
  isDateAtMaxBoundary,
  isTodayDisabled
} from '../../utils/timeNavigationUtils'

interface HorizonsDashboardProps {
  activeView: ActiveView
}

export const HorizonsDashboard: React.FC<HorizonsDashboardProps> = ({
  activeView
}) => {
  const { dayGoals, weekGoals, monthGoals, yearGoals, updateGoal, refreshData } = useData()
  const { columnSortStates, updateColumnSort, goalFilters } = useSettings()
  const [currentDate, setCurrentDate] = useState(() => new Date())
  
  
  const navigation = useMemo(() => {
    const isPrevDisabled = isDateAtMinBoundary(currentDate)
    const isNextDisabled = isDateAtMaxBoundary(currentDate)
    const todayDisabled = isTodayDisabled(currentDate, 'day')

    return {
      day: {
        goToPrev: () => setCurrentDate(prev => addDaysWithBoundary(prev, -1)),
        goToNext: () => setCurrentDate(prev => addDaysWithBoundary(prev, 1)),
        isPrevDisabled,
        isNextDisabled,
        isTodayDisabled: todayDisabled
      },
      week: {
        goToPrev: () => setCurrentDate(prev => addDaysWithBoundary(prev, -7)),
        goToNext: () => setCurrentDate(prev => addDaysWithBoundary(prev, 7)),
        isPrevDisabled,
        isNextDisabled,
        isTodayDisabled: isTodayDisabled(currentDate, 'week')
      },
      month: {
        goToPrev: () => setCurrentDate(prev => addMonthsWithBoundary(prev, -1)),
        goToNext: () => setCurrentDate(prev => addMonthsWithBoundary(prev, 1)),
        isPrevDisabled,
        isNextDisabled,
        isTodayDisabled: isTodayDisabled(currentDate, 'month')
      },
      year: {
        goToPrev: () => setCurrentDate(prev => addYearsWithBoundary(prev.getFullYear(), -1)),
        goToNext: () => setCurrentDate(prev => addYearsWithBoundary(prev.getFullYear(), 1)),
        isPrevDisabled,
        isNextDisabled,
        isTodayDisabled: isTodayDisabled(currentDate, 'year')
      },
      goToToday: () => setCurrentDate(new Date())
    }
  }, [currentDate])

  const containerIds = useMemo(() => {
    const ids = generateContainerIds(currentDate)
    return ids
  }, [currentDate])

  const containerGoals = useMemo(() => {
    const goals: Record<string, Goal[]> = {}
    
    const dayGoalsFiltered = dayGoals
      .filter(goal => !goal.parentId && matchesTimeContext(goal, currentDate, 'day'))
      .filter(g => applyGoalFilters([g], goalFilters).length > 0)
    const sortedDayGoals = sortGoalsByField(dayGoalsFiltered, columnSortStates.day.type, columnSortStates.day.direction)
    goals[containerIds.day] = sortedDayGoals
    
    const weekGoalsFiltered = weekGoals
      .filter(goal => !goal.parentId && matchesTimeContext(goal, currentDate, 'week'))
      .filter(g => applyGoalFilters([g], goalFilters).length > 0)
    const sortedWeekGoals = sortGoalsByField(weekGoalsFiltered, columnSortStates.week.type, columnSortStates.week.direction)
    goals[containerIds.week] = sortedWeekGoals
    
    const monthGoalsFiltered = monthGoals
      .filter(goal => !goal.parentId && matchesTimeContext(goal, currentDate, 'month'))
      .filter(g => applyGoalFilters([g], goalFilters).length > 0)
    const sortedMonthGoals = sortGoalsByField(monthGoalsFiltered, columnSortStates.month.type, columnSortStates.month.direction)
    goals[containerIds.month] = sortedMonthGoals
    
    const yearGoalsFiltered = yearGoals
      .filter(goal => !goal.parentId && matchesTimeContext(goal, currentDate, 'year'))
      .filter(g => applyGoalFilters([g], goalFilters).length > 0)
    const sortedYearGoals = sortGoalsByField(yearGoalsFiltered, columnSortStates.year.type, columnSortStates.year.direction)
    goals[containerIds.year] = sortedYearGoals
    
    return goals
  }, [dayGoals, weekGoals, monthGoals, yearGoals, currentDate, containerIds, columnSortStates, goalFilters])

  const timeSlices = useMemo(() => [
    { id: 'day', containerId: containerIds.day, date: new Date(currentDate), label: '日' },
    { id: 'week', containerId: containerIds.week, date: new Date(currentDate), label: '周' },  
    { id: 'month', containerId: containerIds.month, date: new Date(currentDate), label: '月' },
    { id: 'year', containerId: containerIds.year, date: new Date(currentDate), label: '年' }
  ], [containerIds, currentDate])

  const getContainerIdForColumn = useCallback((columnType: string) => {
    return containerIds[columnType as keyof typeof containerIds]
  }, [containerIds])

  const {
    previewContainerGoals,
    activeGoal,
    dropAnimation,
    handleDragStart,
    handleDragOver,
    handleDragEnd
  } = useViewDragHandling({
    containerGoals,
    updateGoal,
    refreshData,
    timeSlices,
    currentDate,
    viewType: 'dashboard',
    updateColumnSort
  })

  const { handleSortChange } = useHorizonsSortHandling({
    previewContainerGoals,
    updateGoal,
    refreshData,
    updateSort: (columnType, sortType, direction) => updateColumnSort(columnType, sortType, direction),
    getContainerIdForColumn,
    viewName: 'Dashboard'
  })

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  const renderDashboardView = () => (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className="horizons-dashboard">
        <div className="dashboard-columns">
          <DayColumn 
            referenceDate={currentDate}
            containerId={containerIds.day}
            onPrev={navigation.day.goToPrev}
            onToday={navigation.goToToday}
            onNext={navigation.day.goToNext}
            prevDisabled={navigation.day.isPrevDisabled}
            nextDisabled={navigation.day.isNextDisabled}
            todayDisabled={navigation.day.isTodayDisabled}
            sortType={columnSortStates.day.type}
            sortDirection={columnSortStates.day.direction}
            onSortChange={(sortType, direction) => handleSortChange('day', sortType, direction)}
            goals={previewContainerGoals[containerIds.day]}
          />
          <WeekColumn 
            referenceDate={currentDate}
            containerId={containerIds.week}
            onPrev={navigation.week.goToPrev}
            onToday={navigation.goToToday}
            onNext={navigation.week.goToNext}
            prevDisabled={navigation.week.isPrevDisabled}
            nextDisabled={navigation.week.isNextDisabled}
            todayDisabled={navigation.week.isTodayDisabled}
            sortType={columnSortStates.week.type}
            sortDirection={columnSortStates.week.direction}
            onSortChange={(sortType, direction) => handleSortChange('week', sortType, direction)}
            goals={previewContainerGoals[containerIds.week]}
          />
          <MonthColumn 
            referenceDate={currentDate}
            containerId={containerIds.month}
            onPrev={navigation.month.goToPrev}
            onToday={navigation.goToToday}
            onNext={navigation.month.goToNext}
            prevDisabled={navigation.month.isPrevDisabled}
            nextDisabled={navigation.month.isNextDisabled}
            todayDisabled={navigation.month.isTodayDisabled}
            sortType={columnSortStates.month.type}
            sortDirection={columnSortStates.month.direction}
            onSortChange={(sortType, direction) => handleSortChange('month', sortType, direction)}
            goals={previewContainerGoals[containerIds.month]}
          />
          <YearColumn 
            referenceDate={currentDate}
            containerId={containerIds.year}
            onPrev={navigation.year.goToPrev}
            onToday={navigation.goToToday}
            onNext={navigation.year.goToNext}
            prevDisabled={navigation.year.isPrevDisabled}
            nextDisabled={navigation.year.isNextDisabled}
            todayDisabled={navigation.year.isTodayDisabled}
            sortType={columnSortStates.year.type}
            sortDirection={columnSortStates.year.direction}
            onSortChange={(sortType, direction) => handleSortChange('year', sortType, direction)}
            goals={previewContainerGoals[containerIds.year]}
          />
        </div>
      </div>
      <GoalDragOverlay 
        activeGoal={activeGoal}
        dropAnimation={dropAnimation}
      />
    </DndContext>
  )

  const renderSingleView = () => {
    switch (activeView) {
      case 'days':
        return <DaysView />
      case 'weeks':
        return <WeeksView />
      case 'months':
        return <MonthsView />
      case 'years':
        return <YearsView />
      default:
        return renderDashboardView()
    }
  }

  return (
    <div className="content-body">
      {activeView === 'dashboard' ? renderDashboardView() : renderSingleView()}
      <GoalFilterFab />
    </div>
  )
}
