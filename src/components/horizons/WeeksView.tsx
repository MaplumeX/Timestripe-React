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
import { WeekColumn } from './WeekColumn'
import { MonthColumn } from './MonthColumn'
import { GoalDragOverlay } from '../common/GoalDragOverlay'
import { getWeekStart, getWeekNumber } from '../../utils/goalTimeUtils'
import { useViewDragHandling } from '../../hooks/useViewDragHandling'
import { useContainerGoals } from '../../hooks/useContainerGoals'
import { useHorizonsSortHandling } from '../../hooks/useHorizonsSortHandling'
import { 
  addDaysWithBoundary, 
  isDateAtMinBoundary, 
  isDateAtMaxBoundary,
  isTodayDisabled
} from '../../utils/timeNavigationUtils'

export const WeeksView: React.FC = () => {
  const { weekGoals, monthGoals, updateGoal, refreshData } = useData()
  const { viewSortStates, updateViewSort } = useSettings()
  const [currentDate, setCurrentDate] = useState(new Date())

  // 简化的时间导航逻辑
  const navigation = useMemo(() => {
    const isPrevDisabled = isDateAtMinBoundary(currentDate)
    const isNextDisabled = isDateAtMaxBoundary(currentDate)
    const todayDisabled = isTodayDisabled(currentDate, 'week')

    return {
      currentDate,
      goToPrev: () => setCurrentDate(prev => addDaysWithBoundary(prev, -7)),
      goToToday: () => setCurrentDate(new Date()),
      goToNext: () => setCurrentDate(prev => addDaysWithBoundary(prev, 7)),
      isPrevDisabled,
      isNextDisabled,
      isTodayDisabled: todayDisabled
    }
  }, [currentDate])

  // 生成容器IDs
  const containerIds = useMemo(() => {
    const ids: Record<string, string> = {}
    
    // 生成5周的容器ID，当前周在第二列（offset=1）
    for (let i = 0; i < 5; i++) {
      const offset = (i - 1) * 7  // -7, 0, 7, 14, 21天
      const date = new Date(currentDate)
      date.setDate(currentDate.getDate() + offset)
      
      const year = date.getFullYear()
      const weekNumber = getWeekNumber(date)
      ids[`week-${i}`] = `week-${year}-${weekNumber}`
    }
    
    // Month 上下文列
    const year = currentDate.getFullYear()
    const month = currentDate.getMonth() + 1
    ids.month = `month-${year}-${month}`
    
    return ids
  }, [currentDate])

  // 生成时间片数据
  const timeSlices = useMemo(() => {
    const slices = []
    const today = new Date()
    const todayWeekStart = getWeekStart(today)
    const todayYear = todayWeekStart.getFullYear()
    const todayWeekNumber = getWeekNumber(todayWeekStart)

    for (let i = 0; i < 5; i++) {
      const offset = (i - 1) * 7  // -7, 0, 7, 14, 21天
      const date = new Date(currentDate)
      date.setDate(currentDate.getDate() + offset)

      const weekStart = getWeekStart(date)
      const year = weekStart.getFullYear()
      const weekNumber = getWeekNumber(weekStart)

      // 判断是否是当前周
      const isCurrentWeek = year === todayYear && weekNumber === todayWeekNumber

      slices.push({
        id: `week-${i}`,
        containerId: containerIds[`week-${i}`],
        date: new Date(weekStart),
        label: `W${weekNumber}, ${year}`,
        isCurrentWeek
      })
    }

    return slices
  }, [currentDate, containerIds])

  // Month 上下文列数据
  const monthContextColumn = useMemo(() => {
    const year = currentDate.getFullYear()
    const month = currentDate.getMonth()
    const monthNames = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月']
    
    return {
      id: 'month-context',
      containerId: containerIds.month,
      date: new Date(currentDate),
      label: `${monthNames[month]} ${year}`
    }
  }, [currentDate, containerIds])

  // 使用Hook管理容器目标
  const containerGoals = useContainerGoals({
    goalSources: {
      baseGoals: weekGoals,
      contextGoals: monthGoals
    },
    timeSlices,
    contextColumn: monthContextColumn,
    sortStates: viewSortStates.weeksView,
    viewType: 'weeks',
    timeContext: 'week',
    contextType: 'month'
  })

  // 获取列对应的容器ID
  const getContainerIdForColumn = useCallback((columnType: string) => {
    const index = parseInt(columnType.replace('week', ''))
    if (!isNaN(index) && timeSlices[index]) {
      return timeSlices[index].containerId
    }
    if (columnType === 'monthContext' && monthContextColumn) {
      return monthContextColumn.containerId
    }
    return ''
  }, [timeSlices, monthContextColumn])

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
    contextColumn: monthContextColumn,
    currentDate,
    viewType: 'weeks',
    updateViewSort
  })

  // 使用HorizonsDashboard风格的排序处理Hook（修复：支持完整的三参数调用）
  const { handleSortChange } = useHorizonsSortHandling({
    previewContainerGoals,
    updateGoal,
    refreshData,
    updateSort: (columnType, sortType, direction) => updateViewSort('weeksView', columnType, sortType, direction),
    getContainerIdForColumn,
    viewName: 'WeeksView'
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
      <div className="weeks-view">
        <div className="scrollable-columns">
          {timeSlices.map((timeSlice, index) => {
            const columnName = `week${index}` as keyof typeof viewSortStates.weeksView
            const sortConfig = viewSortStates.weeksView[columnName]

            return (
              <WeekColumn
                key={timeSlice.id}
                referenceDate={timeSlice.date}
                title={timeSlice.label}
                containerId={timeSlice.containerId}
                goals={previewContainerGoals[timeSlice.containerId]}
                sortType={viewSortStates.weeksView[`week${index}` as keyof typeof viewSortStates.weeksView].type}
                sortDirection={viewSortStates.weeksView[`week${index}` as keyof typeof viewSortStates.weeksView].direction}
                onSortChange={(sortType, direction) => handleSortChange(`week${index}`, sortType, direction)}
                onPrev={index === 4 ? navigation.goToPrev : undefined}
                onToday={index === 4 ? navigation.goToToday : undefined}
                onNext={index === 4 ? navigation.goToNext : undefined}
                prevDisabled={index === 4 ? navigation.isPrevDisabled : undefined}
                nextDisabled={index === 4 ? navigation.isNextDisabled : undefined}
                todayDisabled={index === 4 ? navigation.isTodayDisabled : undefined}
                className={timeSlice.isCurrentWeek ? 'current-week' : ''}
              />
            )
          })}
          
          {/* Month column as context */}
          <MonthColumn 
            referenceDate={monthContextColumn.date}
            title={monthContextColumn.label}
            className="month-context-in-weeks"
            containerId={monthContextColumn.containerId}
            goals={previewContainerGoals[monthContextColumn.containerId]}
            sortType={viewSortStates.weeksView.monthContext.type}
            sortDirection={viewSortStates.weeksView.monthContext.direction}
            onSortChange={(sortType, direction) => handleSortChange('monthContext', sortType, direction)}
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
