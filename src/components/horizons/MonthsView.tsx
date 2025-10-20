/**
 * 组件：MonthsView
 * 职责：展示“最近 5 个月”的滚动列视图（中心为当前月），并在右侧提供年上下文列。
 * 设计：
 * - timeSlices：构造 5 个月列与容器 ID；yearContextColumn 作为上下文列。
 * - 数据：useContainerGoals 统一按时间上下文聚合容器目标（月为基础，年为上下文）。
 * - 拖拽：useViewDragHandling 处理跨列拖拽与预览。
 * - 排序：useHorizonsSortHandling 与 SettingsContext.viewSortStates.monthsView 对齐。
 * 性能：
 * - useMemo 缓存容器 ID、时间切片、导航禁用态与容器目标。
 */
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

  // 构建导航与禁用态（按月移动，受边界规则约束）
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

  // 基于当前月生成 5 个月列 + 1 个年上下文列的容器 ID
  const containerIds = useMemo(() => {
    const ids: Record<string, string> = {}
    
    for (let i = 0; i < 5; i++) {
      const offset = i - 1
      const date = new Date(currentDate)
      date.setMonth(currentDate.getMonth() + offset, 1)
      
      const year = date.getFullYear()
      const month = date.getMonth() + 1
      ids[`month-${i}`] = `month-${year}-${month}`
    }
    
    const year = currentDate.getFullYear()
    ids.year = `year-${year}`
    
    return ids
  }, [currentDate])

  // 生成 5 个月列的时间切片，标记“本月”列用于高亮
  const timeSlices = useMemo(() => {
    const slices = []
    const monthNames = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月']
    const today = new Date()
    const todayYear = today.getFullYear()
    const todayMonth = today.getMonth()

    for (let i = 0; i < 5; i++) {
      const offset = i - 1
      const date = new Date(currentDate)
      date.setMonth(currentDate.getMonth() + offset, 1)

      const year = date.getFullYear()
      const month = date.getMonth()
      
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

  // 右侧年上下文列（辅助理解月列的年份归属）
  const yearContextColumn = useMemo(() => {
    const year = currentDate.getFullYear()
    
    return {
      id: 'year-context',
      containerId: containerIds.year,
      date: new Date(currentDate),
      label: `${year}年`
    }
  }, [currentDate, containerIds])

  // 统一按时间上下文聚合容器目标：基础（月）+ 上下文（年）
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

  // 将列名（month0..month4/yearContext）映射为容器 ID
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

  // 统一排序入口：映射到 monthsView 的每列排序状态
  const { handleSortChange } = useHorizonsSortHandling({
    previewContainerGoals,
    updateGoal,
    refreshData,
    updateSort: (columnType, sortType, direction) => updateViewSort('monthsView', columnType, sortType, direction),
    getContainerIdForColumn,
    viewName: 'MonthsView'
  })

  // DnD 传感器：指针 + 键盘（可访问性）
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
