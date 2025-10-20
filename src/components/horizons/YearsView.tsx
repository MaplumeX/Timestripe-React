import React, { useState, useMemo, useCallback } from 'react'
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
import { YearColumn } from './YearColumn'
import { GoalDragOverlay } from '../common/GoalDragOverlay'
import { useViewDragHandling } from '../../hooks/useViewDragHandling'
import { useContainerGoals } from '../../hooks/useContainerGoals'
import { useHorizonsSortHandling } from '../../hooks/useHorizonsSortHandling'
import { 
  addYearsWithBoundary, 
  isDateAtMinBoundary, 
  isDateAtMaxBoundary,
  isTodayDisabled
} from '../../utils/timeNavigationUtils'

export const YearsView: React.FC = () => {
  const { yearGoals, updateGoal, refreshData } = useData()
  const { viewSortStates, updateViewSort } = useSettings()
  const [currentDate, setCurrentDate] = useState(new Date())

  const navigation = useMemo(() => {
    const isPrevDisabled = isDateAtMinBoundary(currentDate)
    const isNextDisabled = isDateAtMaxBoundary(currentDate)
    const todayDisabled = isTodayDisabled(currentDate, 'year')

    return {
      currentDate,
      goToPrev: () => setCurrentDate(prev => addYearsWithBoundary(prev.getFullYear(), -1)),
      goToToday: () => setCurrentDate(new Date()),
      goToNext: () => setCurrentDate(prev => addYearsWithBoundary(prev.getFullYear(), 1)),
      isPrevDisabled,
      isNextDisabled,
      isTodayDisabled: todayDisabled
    }
  }, [currentDate])

  const containerIds = useMemo(() => {
    const ids: Record<string, string> = {}
    
    for (let i = 0; i < 5; i++) {
      const offset = i - 1
      const year = currentDate.getFullYear() + offset
      ids[`year-${i}`] = `year-${year}`
    }
    
    return ids
  }, [currentDate])

  const timeSlices = useMemo(() => {
    const slices = []
    const today = new Date()
    
    for (let i = 0; i < 5; i++) {
      const offset = i - 1
      const year = currentDate.getFullYear() + offset
      const date = new Date(year, 0, 1)
      
      const isCurrentYear = year === today.getFullYear()
      
      slices.push({
        id: `year-${i}`,
        containerId: containerIds[`year-${i}`],
        date: new Date(date),
        label: year.toString(),
        isCurrentYear
      })
    }
    
    return slices
  }, [currentDate, containerIds])

  const containerGoals = useContainerGoals({
    goalSources: {
      baseGoals: yearGoals
    },
    timeSlices,
    contextColumn: undefined,
    sortStates: viewSortStates.yearsView,
    viewType: 'years',
    timeContext: 'year'
  })

  const getContainerIdForColumn = useCallback((columnType: string) => {
    const index = parseInt(columnType.replace('year', ''))
    if (!isNaN(index) && timeSlices[index]) {
      return timeSlices[index].containerId
    }
    return ''
  }, [timeSlices])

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
    viewType: 'years',
    updateViewSort
  })

  const { handleSortChange } = useHorizonsSortHandling({
    previewContainerGoals,
    updateGoal,
    refreshData,
    updateSort: (columnType, sortType, direction) => updateViewSort('yearsView', columnType, sortType, direction),
    getContainerIdForColumn,
    viewName: 'YearsView'
  })

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className="years-view">
        <div className="scrollable-columns">
          {timeSlices.map((timeSlice, index) => {
            const columnName = `year${index}` as keyof typeof viewSortStates.yearsView
            const sortConfig = viewSortStates.yearsView[columnName]
            
            return (
              <YearColumn
                key={timeSlice.id}
                referenceDate={timeSlice.date}
                title={timeSlice.label}
                containerId={timeSlice.containerId}
                goals={previewContainerGoals[timeSlice.containerId]}
                sortType={viewSortStates.yearsView[`year${index}` as keyof typeof viewSortStates.yearsView].type}
                sortDirection={viewSortStates.yearsView[`year${index}` as keyof typeof viewSortStates.yearsView].direction}
                onSortChange={(sortType, direction) => handleSortChange(`year${index}`, sortType, direction)}
                onPrev={index === 4 ? navigation.goToPrev : undefined}
                onToday={index === 4 ? navigation.goToToday : undefined}
                onNext={index === 4 ? navigation.goToNext : undefined}
                prevDisabled={index === 4 ? navigation.isPrevDisabled : undefined}
                nextDisabled={index === 4 ? navigation.isNextDisabled : undefined}
                todayDisabled={index === 4 ? navigation.isTodayDisabled : undefined}
                className={timeSlice.isCurrentYear ? 'current-year' : ''}
              />
            )
          })}
        </div>
      </div>
      
      <GoalDragOverlay 
        activeGoal={activeGoal}
        dropAnimation={dropAnimation}
      />
    </DndContext>
  )
}
