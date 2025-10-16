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
import { DayColumn } from './DayColumn'
import { WeekColumn } from './WeekColumn'
import { GoalDragOverlay } from '../common/GoalDragOverlay'
import { getWeekNumber } from '../../utils/goalTimeUtils'
import { useViewDragHandling } from '../../hooks/useViewDragHandling'
import { useContainerGoals } from '../../hooks/useContainerGoals'
import { useHorizonsSortHandling } from '../../hooks/useHorizonsSortHandling'
import { useSortHandling } from '../../hooks/useSortHandling'
import { 
  addDaysWithBoundary, 
  isDateAtMinBoundary, 
  isDateAtMaxBoundary,
  isTodayDisabled
} from '../../utils/timeNavigationUtils'
import { toDateKey } from '../../utils/dateKey'

export const DaysView: React.FC = () => {
  const { dayGoals, weekGoals, updateGoal, refreshData } = useData()
  const { viewSortStates, updateViewSort } = useSettings()
  const [currentDate, setCurrentDate] = useState(new Date())

  // 简化的时间导航逻辑
  const navigation = useMemo(() => {
    const isPrevDisabled = isDateAtMinBoundary(currentDate)
    const isNextDisabled = isDateAtMaxBoundary(currentDate)
    const todayDisabled = isTodayDisabled(currentDate, 'day')

    return {
      currentDate,
      goToPrev: () => setCurrentDate(prev => addDaysWithBoundary(prev, -1)),
      goToToday: () => setCurrentDate(new Date()),
      goToNext: () => setCurrentDate(prev => addDaysWithBoundary(prev, 1)),
      isPrevDisabled,
      isNextDisabled,
      isTodayDisabled: todayDisabled
    }
  }, [currentDate])

  // 生成容器IDs
  const containerIds = useMemo(() => {
    const ids: Record<string, string> = {}
    
    // 生成5天的容器ID，今天在第二列（offset=1）
    for (let i = 0; i < 5; i++) {
      const offset = i - 1  // -1, 0, 1, 2, 3
      const date = new Date(currentDate)
      date.setDate(currentDate.getDate() + offset)
      const dateStr = toDateKey(date)
      ids[`day-${i}`] = `day-${dateStr}`
    }
    
    // Week 上下文列
    const weekNumber = getWeekNumber(currentDate)
    ids.week = `week-${currentDate.getFullYear()}-${weekNumber}`
    
    return ids
  }, [currentDate])

  // 生成时间片数据
  const timeSlices = useMemo(() => {
    const slices = []
    const today = new Date()
    
    for (let i = 0; i < 5; i++) {
      const offset = i - 1  // -1, 0, 1, 2, 3
      const date = new Date(currentDate)
      date.setDate(currentDate.getDate() + offset)
      const isToday = date.toDateString() === today.toDateString()
      
      slices.push({
        id: `day-${i}`,
        containerId: containerIds[`day-${i}`],
        date: new Date(date),
        label: date.toLocaleDateString('zh-CN', { 
          month: 'short', 
          day: 'numeric',
          weekday: 'short'
        }),
        isToday
      })
    }
    
    return slices
  }, [currentDate, containerIds])

  // Week 上下文列数据
  const weekContextColumn = useMemo(() => {
    const weekNumber = getWeekNumber(currentDate)
    return {
      id: 'week-context',
      containerId: containerIds.week,
      date: new Date(currentDate),
      label: `W${weekNumber}, ${currentDate.getFullYear()}`
    }
  }, [currentDate, containerIds])

  // 使用Hook管理容器目标
  const containerGoals = useContainerGoals({
    goalSources: {
      baseGoals: dayGoals,
      contextGoals: weekGoals
    },
    timeSlices,
    contextColumn: weekContextColumn,
    sortStates: viewSortStates.daysView,
    viewType: 'days',
    timeContext: 'day',
    contextType: 'week'
  })

  // 获取列对应的容器ID
  const getContainerIdForColumn = useCallback((columnType: string) => {
    const index = parseInt(columnType.replace('day', ''))
    if (!isNaN(index) && timeSlices[index]) {
      return timeSlices[index].containerId
    }
    if (columnType === 'weekContext' && weekContextColumn) {
      return weekContextColumn.containerId
    }
    return ''
  }, [timeSlices, weekContextColumn])

  // 使用拖拽处理Hook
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
    contextColumn: weekContextColumn,
    currentDate,
    viewType: 'days',
    updateViewSort
  })

  // 使用HorizonsDashboard风格的排序处理Hook（修复：支持完整的三参数调用）
  const { handleSortChange } = useHorizonsSortHandling({
    previewContainerGoals,
    updateGoal,
    refreshData,
    updateSort: (columnType, sortType, direction) => updateViewSort('daysView', columnType, sortType, direction),
    getContainerIdForColumn,
    viewName: 'DaysView'
  })

  // 拖拽传感器配置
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
      <div className="days-view">
        <div className="scrollable-columns">
          {timeSlices.map((timeSlice, index) => {
            const columnName = `day${index}` as keyof typeof viewSortStates.daysView
            const sortConfig = viewSortStates.daysView[columnName]
            
            return (
              <DayColumn
                key={timeSlice.id}
                referenceDate={timeSlice.date}
                containerId={timeSlice.containerId}
                goals={previewContainerGoals[timeSlice.containerId]}
                sortType={viewSortStates.daysView[`day${index}` as keyof typeof viewSortStates.daysView].type}
                sortDirection={viewSortStates.daysView[`day${index}` as keyof typeof viewSortStates.daysView].direction}
                onSortChange={(sortType, direction) => handleSortChange(`day${index}`, sortType, direction)}
                onPrev={index === 4 ? navigation.goToPrev : undefined}
                onToday={index === 4 ? navigation.goToToday : undefined}
                onNext={index === 4 ? navigation.goToNext : undefined}
                prevDisabled={index === 4 ? navigation.isPrevDisabled : undefined}
                nextDisabled={index === 4 ? navigation.isNextDisabled : undefined}
                todayDisabled={index === 4 ? navigation.isTodayDisabled : undefined}
                className={timeSlice.isToday ? 'today-column' : ''}
              />
            )
          })}
          
          {/* Week column as context */}
          <WeekColumn 
            referenceDate={weekContextColumn.date} 
            title={weekContextColumn.label}
            className="week-context-in-days"
            containerId={weekContextColumn.containerId}
            goals={previewContainerGoals[weekContextColumn.containerId]}
            sortType={viewSortStates.daysView.weekContext.type}
            sortDirection={viewSortStates.daysView.weekContext.direction}
            onSortChange={(sortType, direction) => handleSortChange('weekContext', sortType, direction)}
          />
        </div>
      </div>
      
      <GoalDragOverlay 
        activeGoal={activeGoal}
        dropAnimation={dropAnimation}
      />
    </DndContext>
  )
}
