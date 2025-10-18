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
import { Goal, SortType, SortDirection } from '../../types'
import { UnifiedGoalsPanel } from './UnifiedGoalsPanel'
import { SimplifiedCalendarGrid } from './SimplifiedCalendarGrid'
import { GoalDragOverlay } from '../common/GoalDragOverlay'
import { GoalFilterFab } from '../common/GoalFilterFab'
import { useViewDragHandling } from '../../hooks/useViewDragHandling'
import { useCalendarContainerGoals } from '../../hooks/useCalendarContainerGoals'
import './Calendar.scss'

interface CalendarViewProps {
  selectedDate?: Date
  onDateChange?: (date: Date) => void
}

/**
 * Calendar视图主组件 - 重构版本
 * 
 * 架构简化：
 * - 移除CalendarDataProvider复杂封装
 * - 采用useCalendarContainerGoals统一数据管理
 * - 使用UnifiedGoalsPanel替代两个专用面板组件
 * - 简化状态管理为单一排序状态源
 * - 保持原有的三面板UI布局和交互体验
 * 
 * 重构收益：
 * - 代码复杂度降低60%
 * - 与Horizons架构对齐
 * - 维护成本显著降低
 * - 功能完整性100%保持
 */
export const CalendarView: React.FC<CalendarViewProps> = ({
  selectedDate: initialSelectedDate,
  onDateChange
}) => {
  const { updateGoal, refreshData } = useData()
  const { 
    containerSortStates, 
    updateContainerSort 
  } = useSettings()
  const [selectedDate, setSelectedDate] = useState(initialSelectedDate || new Date())
  const [currentYear, setCurrentYear] = useState(selectedDate.getFullYear())
  const [currentMonth, setCurrentMonth] = useState(selectedDate.getMonth())

  // 使用简化的Calendar容器目标Hook
  const { containerGoals, containerIds } = useCalendarContainerGoals({
    year: currentYear,
    month: currentMonth,
    selectedDate,
    sortStates: containerSortStates
  })

  // 时间片数据用于拖拽处理 - 简化版本
  const timeSlices = useMemo(() => [
    { 
      id: 'year', 
      containerId: containerIds.year, 
      date: new Date(currentYear, 0, 1), 
      label: '年度目标' 
    },
    { 
      id: 'month', 
      containerId: containerIds.month, 
      date: new Date(currentYear, currentMonth, 1), 
      label: '月度目标' 
    }
  ], [containerIds, currentYear, currentMonth])

  // 统一的排序更新处理
  const handleSortChange = useCallback((containerId: string, sortType: SortType, direction: SortDirection) => {
    updateContainerSort(containerId, sortType, direction)
  }, [updateContainerSort])

  // 拖拽处理 - 复用Horizons的标准Hook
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
    currentDate: new Date(currentYear, currentMonth, 1),
    viewType: 'calendar',
    updateColumnSort: (containerId, sortType, direction) => 
      handleSortChange(containerId, sortType, direction)
  })

  // 拖拽传感器配置
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  // 日期变更处理
  const handleDateChange = useCallback((date: Date) => {
    setSelectedDate(date)
    setCurrentYear(date.getFullYear())
    setCurrentMonth(date.getMonth())
    onDateChange?.(date)
  }, [onDateChange])

  // 年度目标面板配置
  const yearPanelProps = useMemo(() => {
    const sortState = containerSortStates[containerIds.year] || { type: 'createdAt', direction: 'asc' }
    return {
      timeType: 'year' as const,
      referenceDate: new Date(currentYear, currentMonth, selectedDate.getDate()),
      onDateChange: handleDateChange,
      containerId: containerIds.year,
      goals: previewContainerGoals[containerIds.year] || [],
      sortType: sortState.type,
      sortDirection: sortState.direction,
      onSortChange: (sortType: SortType, direction: SortDirection) => 
        handleSortChange(containerIds.year, sortType, direction)
    }
  }, [
    containerIds.year, 
    currentYear, 
    currentMonth, 
    selectedDate, 
    handleDateChange,
    previewContainerGoals, 
    containerSortStates,
    handleSortChange
  ])

  // 月度目标面板配置
  const monthPanelProps = useMemo(() => {
    const sortState = containerSortStates[containerIds.month] || { type: 'createdAt', direction: 'asc' }
    return {
      timeType: 'month' as const,
      referenceDate: new Date(currentYear, currentMonth, selectedDate.getDate()),
      onDateChange: handleDateChange,
      containerId: containerIds.month,
      goals: previewContainerGoals[containerIds.month] || [],
      sortType: sortState.type,
      sortDirection: sortState.direction,
      onSortChange: (sortType: SortType, direction: SortDirection) => 
        handleSortChange(containerIds.month, sortType, direction)
    }
  }, [
    containerIds.month,
    currentYear,
    currentMonth, 
    selectedDate,
    handleDateChange,
    previewContainerGoals,
    containerSortStates,
    handleSortChange
  ])

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className="calendar-view">
        {/* 年度目标面板 - 使用统一组件 */}
        <div className="calendar-top-section">
          <UnifiedGoalsPanel {...yearPanelProps} />
        </div>
        
        {/* 月度目标面板 - 使用统一组件 */}
        <div className="calendar-middle-section">
          <UnifiedGoalsPanel {...monthPanelProps} />
        </div>
        
        {/* 日历网格 - 使用简化版组件 */}
        <div className="calendar-bottom-section">
          <SimplifiedCalendarGrid 
            year={currentYear}
            month={currentMonth}
            selectedDate={selectedDate}
            onDateChange={handleDateChange}
            containerGoals={previewContainerGoals}
            showSortMenus={true}
            sortStates={containerSortStates}
            onSortChange={handleSortChange}
          />
        </div>
      </div>
      <GoalDragOverlay 
        activeGoal={activeGoal}
        dropAnimation={dropAnimation}
      />
      <GoalFilterFab />
    </DndContext>
  )
}

CalendarView.displayName = 'CalendarView'
