/**
 * 组件：CalendarView
 * 职责：提供年/月目标面板与月历网格的一体化视图，支持跨容器拖拽与统一排序。
 * 架构要点：
 * - 状态来源：DataContext（目标更新）、SettingsContext.containerSortStates（容器排序）。
 * - 容器与拖拽：统一使用 calendar-* 容器ID；@dnd-kit 由 useViewDragHandling 统一处理生命周期与预览。
 * - 排序：通过 SettingsContext.updateContainerSort 维护容器级排序（年/月/周/日）。
 * - 数据聚合：useCalendarContainerGoals 负责按年/月/网格容器生成目标与容器ID。
 * 关键交互：
 * - 日期变更驱动 year/month 与 selectedDate 联动，影响容器ID与网格。
 * - 目标跨日/周/面板拖拽，UI 预览与数据更新解耦。
 * 性能：
 * - useMemo 缓存 timeSlices 与派生的子组件 props，减少重复计算。
 * - 精确依赖，避免不必要渲染。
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
import { SortType, SortDirection } from '../../types'
import { GoalsPanel } from './GoalsPanel'
import { CalendarGrid } from './CalendarGrid'
import { GoalDragOverlay } from '../common/GoalDragOverlay'
import { GoalFilterFab } from '../common/GoalFilterFab'
import { useViewDragHandling } from '../../hooks/useViewDragHandling'
import { useCalendarContainerGoals } from '../../hooks/useCalendarContainerGoals'
import './Calendar.scss'

/**
 * CalendarView 组件入参
 * @property selectedDate 初始选中日期（可选，外部受控入口）
 * @property onDateChange 日期变化回调（切换月/年或选择某天）
 */

interface CalendarViewProps {
  selectedDate?: Date
  onDateChange?: (date: Date) => void
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  selectedDate: initialSelectedDate,
  onDateChange
}) => {
  const { updateGoal } = useData()
  const { 
    containerSortStates, 
    updateContainerSort 
  } = useSettings()
  const [selectedDate, setSelectedDate] = useState(initialSelectedDate || new Date())
  const [currentYear, setCurrentYear] = useState(selectedDate.getFullYear())
  const [currentMonth, setCurrentMonth] = useState(selectedDate.getMonth())

  const { containerGoals, containerIds } = useCalendarContainerGoals({
    year: currentYear,
    month: currentMonth,
    sortStates: containerSortStates
  })

  // 年/月容器 timeSlices：为拖拽统一提供时间上下文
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

  // 统一容器排序入口：映射到 SettingsContext.containerSortStates
  const handleSortChange = useCallback((containerId: string, sortType: SortType, direction: SortDirection) => {
    updateContainerSort(containerId, sortType, direction)
  }, [updateContainerSort])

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
    timeSlices,
    currentDate: new Date(currentYear, currentMonth, 1),
    viewType: 'calendar',
    updateContainerSort: (containerId, sortType, direction) =>
      handleSortChange(containerId, sortType, direction)
  })

  // DnD 传感器：指针 + 键盘（可访问性）
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  // 日期切换：驱动年/月/selectedDate 一致更新
  const handleDateChange = useCallback((date: Date) => {
    setSelectedDate(date)
    setCurrentYear(date.getFullYear())
    setCurrentMonth(date.getMonth())
    onDateChange?.(date)
  }, [onDateChange])

  // 顶部年度目标面板入参（派生自容器排序状态）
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

  // 中部月度目标面板入参（派生自容器排序状态）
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
        <div className="calendar-top-section">
          <GoalsPanel {...yearPanelProps} />
        </div>
        
        <div className="calendar-middle-section">
          <GoalsPanel {...monthPanelProps} />
        </div>
        
        <div className="calendar-bottom-section">
          <CalendarGrid 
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
