/**
 * 组件：YearsView
 * 职责：展示“最近 5 年”的滚动列视图（中心为当前年）。
 * 设计：
 * - timeSlices：构造 5 个年列与容器 ID。
 * - 数据：useContainerGoals 统一按时间上下文聚合容器目标（年）。
 * - 拖拽：useViewDragHandling 处理跨列拖拽与预览。
 * - 排序：useHorizonsSortHandling 与 SettingsContext.viewSortStates.yearsView 对齐。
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

  // 构建导航与禁用态（按年移动，受边界规则约束）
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

  // 基于当前年生成 5 个年列的容器 ID
  const containerIds = useMemo(() => {
    const ids: Record<string, string> = {}
    
    for (let i = 0; i < 5; i++) {
      const offset = i - 1
      const year = currentDate.getFullYear() + offset
      ids[`year-${i}`] = `year-${year}`
    }
    
    return ids
  }, [currentDate])

  // 生成 5 个年列的时间切片，标记“本年”列用于高亮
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

  // 统一按时间上下文聚合容器目标：基础（年）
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

  // 将列名（year0..year4）映射为容器 ID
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

  // 统一排序入口：映射到 yearsView 的每列排序状态
  const { handleSortChange } = useHorizonsSortHandling({
    previewContainerGoals,
    updateGoal,
    refreshData,
    updateSort: (columnType, sortType, direction) => updateViewSort('yearsView', columnType, sortType, direction),
    getContainerIdForColumn,
    viewName: 'YearsView'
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
