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
import { MonthColumn } from './MonthColumn'
import { YearColumn } from './YearColumn'
import { GoalDragOverlay } from '../common/GoalDragOverlay'
import { useViewDragHandling } from '../../hooks/useViewDragHandling'
import { useContainerGoals } from '../../hooks/useContainerGoals'
import { useHorizonsSortHandling } from '../../hooks/useHorizonsSortHandling'
import { 
  addMonthsWithBoundary, 
  isDateAtMinBoundary, 
  isDateAtMaxBoundary,
  isTodayDisabled
} from '../../utils/timeNavigationUtils'

export const MonthsView: React.FC = () => {
  const { monthGoals, yearGoals, updateGoal, refreshData } = useData()
  const { viewSortStates, updateViewSort } = useSettings()
  const [currentDate, setCurrentDate] = useState(new Date())

  // 简化的时间导航逻辑
  const navigation = useMemo(() => {
    const isPrevDisabled = isDateAtMinBoundary(currentDate)
    const isNextDisabled = isDateAtMaxBoundary(currentDate)
    const todayDisabled = isTodayDisabled(currentDate, 'month')

    return {
      currentDate,
      goToPrev: () => setCurrentDate(prev => addMonthsWithBoundary(prev, -1)),
      goToToday: () => setCurrentDate(new Date()),
      goToNext: () => setCurrentDate(prev => addMonthsWithBoundary(prev, 1)),
      isPrevDisabled,
      isNextDisabled,
      isTodayDisabled: todayDisabled
    }
  }, [currentDate])

  // 生成容器IDs
  const containerIds = useMemo(() => {
    const ids: Record<string, string> = {}
    
    // 生成5个月的容器ID，当前月在第二列（offset=1）
    for (let i = 0; i < 5; i++) {
      const offset = i - 1  // -1, 0, 1, 2, 3月
      const date = new Date(currentDate)
      date.setMonth(currentDate.getMonth() + offset, 1)
      
      const year = date.getFullYear()
      const month = date.getMonth() + 1
      ids[`month-${i}`] = `month-${year}-${month}`
    }
    
    // Year 上下文列
    const year = currentDate.getFullYear()
    ids.year = `year-${year}`
    
    return ids
  }, [currentDate])

  // 生成时间片数据
  const timeSlices = useMemo(() => {
    const slices = []
    const monthNames = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月']
    const today = new Date()
    const todayYear = today.getFullYear()
    const todayMonth = today.getMonth()

    for (let i = 0; i < 5; i++) {
      const offset = i - 1  // -1, 0, 1, 2, 3月
      const date = new Date(currentDate)
      date.setMonth(currentDate.getMonth() + offset, 1)

      const year = date.getFullYear()
      const month = date.getMonth()

      // 判断是否是当前月
      const isCurrentMonth = year === todayYear && month === todayMonth

      slices.push({
        id: `month-${i}`,
        containerId: containerIds[`month-${i}`],
        date: new Date(date),
        label: `${monthNames[month]} ${year}`,
        isCurrentMonth
      })
    }

    return slices
  }, [currentDate, containerIds])

  // Year 上下文列数据
  const yearContextColumn = useMemo(() => {
    const year = currentDate.getFullYear()
    
    return {
      id: 'year-context',
      containerId: containerIds.year,
      date: new Date(currentDate),
      label: `${year}年`
    }
  }, [currentDate, containerIds])

  // 使用Hook管理容器目标
  const containerGoals = useContainerGoals({
    goalSources: {
      baseGoals: monthGoals,
      contextGoals: yearGoals
    },
    timeSlices,
    contextColumn: yearContextColumn,
    sortStates: viewSortStates.monthsView,
    viewType: 'months',
    timeContext: 'month',
    contextType: 'year'
  })

  // 获取列对应的容器ID
  const getContainerIdForColumn = useCallback((columnType: string) => {
    const index = parseInt(columnType.replace('month', ''))
    if (!isNaN(index) && timeSlices[index]) {
      return timeSlices[index].containerId
    }
    if (columnType === 'yearContext' && yearContextColumn) {
      return yearContextColumn.containerId
    }
    return ''
  }, [timeSlices, yearContextColumn])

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
    contextColumn: yearContextColumn,
    currentDate,
    viewType: 'months',
    updateViewSort
  })

  // 使用HorizonsDashboard风格的排序处理Hook（修复：支持完整的三参数调用）
  const { handleSortChange } = useHorizonsSortHandling({
    previewContainerGoals,
    updateGoal,
    refreshData,
    updateSort: (columnType, sortType, direction) => updateViewSort('monthsView', columnType, sortType, direction),
    getContainerIdForColumn,
    viewName: 'MonthsView'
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
      <div className="months-view">
        <div className="scrollable-columns">
          {timeSlices.map((timeSlice, index) => {
            const columnName = `month${index}` as keyof typeof viewSortStates.monthsView
            const sortConfig = viewSortStates.monthsView[columnName]

            return (
              <MonthColumn
                key={timeSlice.id}
                referenceDate={timeSlice.date}
                title={timeSlice.label}
                containerId={timeSlice.containerId}
                goals={previewContainerGoals[timeSlice.containerId]}
                sortType={viewSortStates.monthsView[`month${index}` as keyof typeof viewSortStates.monthsView].type}
                sortDirection={viewSortStates.monthsView[`month${index}` as keyof typeof viewSortStates.monthsView].direction}
                onSortChange={(sortType, direction) => handleSortChange(`month${index}`, sortType, direction)}
                onPrev={index === 4 ? navigation.goToPrev : undefined}
                onToday={index === 4 ? navigation.goToToday : undefined}
                onNext={index === 4 ? navigation.goToNext : undefined}
                prevDisabled={index === 4 ? navigation.isPrevDisabled : undefined}
                nextDisabled={index === 4 ? navigation.isNextDisabled : undefined}
                todayDisabled={index === 4 ? navigation.isTodayDisabled : undefined}
                className={timeSlice.isCurrentMonth ? 'current-month' : ''}
              />
            )
          })}
          
          {/* Year column as context */}
          <YearColumn 
            referenceDate={yearContextColumn.date}
            title={yearContextColumn.label}
            className="year-context-in-months"
            containerId={yearContextColumn.containerId}
            goals={previewContainerGoals[yearContextColumn.containerId]}
            sortType={viewSortStates.monthsView.yearContext.type}
            sortDirection={viewSortStates.monthsView.yearContext.direction}
            onSortChange={(sortType, direction) => handleSortChange('yearContext', sortType, direction)}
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
