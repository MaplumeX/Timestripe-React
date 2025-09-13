import React, { useState, useMemo } from 'react'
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
import { useSettings, ColumnSortStates } from '../../contexts/SettingsContext'
import { Task, SortDirection } from '../../types'
import { YearlyGoalsPanel } from './YearlyGoalsPanel'
import { MonthlyGoalsPanel } from './MonthlyGoalsPanel'
import { CalendarGrid } from './CalendarGrid'
import { TaskDragOverlay } from '../common/TaskDragOverlay'
import { useViewDragHandling } from '../../hooks/useViewDragHandling'
import { useCalendarTasks } from '../../hooks/useCalendarTasks'
import { useOptimizedTimeSlices } from '../../hooks/useOptimizedTimeSlices'
import { sortTasksByField } from '../../utils/taskSorting'
import './Calendar.css'

interface CalendarViewProps {
  selectedDate?: Date
  onDateChange?: (date: Date) => void
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  selectedDate: initialSelectedDate,
  onDateChange
}) => {
  const { yearTasks, monthTasks, updateTask, refreshData } = useData()
  const { containerSortStates, updateContainerSort, getContainerSort } = useSettings()
  const [selectedDate, setSelectedDate] = useState(initialSelectedDate || new Date())
  const [currentYear, setCurrentYear] = useState(selectedDate.getFullYear())
  const [currentMonth, setCurrentMonth] = useState(selectedDate.getMonth())

  // 生成容器IDs - 统一使用calendar前缀
  const containerIds = useMemo(() => ({
    year: `calendar-year-${currentYear}`,
    month: `calendar-month-${currentYear}-${currentMonth}`
  }), [currentYear, currentMonth])

  // 统一获取容器排序状态 - 所有容器使用containerSortStates
  const yearSortState = getContainerSort(containerIds.year, { type: 'createdAt', direction: 'asc' })
  const monthSortState = getContainerSort(containerIds.month, { type: 'createdAt', direction: 'asc' })

  // 获取日历网格的完整任务数据
  const { dayTasks, weekTasks } = useData()
  const { containerTasks: calendarGridTasks } = useCalendarTasks({
    year: currentYear,
    month: currentMonth,
    dayTasks,
    weekTasks
  })

  // 构建完整的容器任务数据（年度+月度+日历网格） - 统一状态管理
  const containerTasks = useMemo(() => {
    const tasks: Record<string, Task[]> = {}
    
    // 年度目标任务 - 使用统一的容器状态
    const yearTasksFiltered = yearTasks.filter(task => 
      !task.parentId && task.plannedYear === currentYear
    )
    tasks[containerIds.year] = sortTasksByField(
      yearTasksFiltered, 
      yearSortState.type, 
      yearSortState.direction
    )

    // 月度目标任务 - 使用统一的容器状态
    const monthTasksFiltered = monthTasks.filter(task => 
      !task.parentId && 
      task.plannedYear === currentYear && 
      task.plannedMonth === (currentMonth + 1)
    )
    tasks[containerIds.month] = sortTasksByField(
      monthTasksFiltered, 
      monthSortState.type, 
      monthSortState.direction
    )
    
    // 添加日历网格的day和week容器任务
    Object.keys(calendarGridTasks).forEach(containerId => {
      tasks[containerId] = calendarGridTasks[containerId]
    })
    
    return tasks
  }, [yearTasks, monthTasks, currentYear, currentMonth, containerIds, yearSortState, monthSortState, calendarGridTasks])

  // 性能优化：使用预计算和缓存的 TimeSlices
  const { timeSlices, performanceInfo } = useOptimizedTimeSlices({
    currentYear,
    currentMonth,
    containerIds
  })

  // 开发环境下的性能监控
  if (process.env.NODE_ENV === 'development') {
    console.log('📊 Calendar性能统计:', {
      ...performanceInfo,
      时间片总数: performanceInfo.totalSlices,
      日容器数: performanceInfo.daySlices,
      周容器数: performanceInfo.weekSlices,
      基础容器数: performanceInfo.baseSlices,
      缓存优化: '✅ 已启用'
    })
  }

  // 拖拽处理 - 使用 calendar 独立 viewType
  const {
    previewContainerTasks,
    activeTask,
    dropAnimation,
    handleDragStart,
    handleDragOver,
    handleDragEnd
  } = useViewDragHandling({
    containerTasks,
    updateTask,
    refreshData,
    timeSlices,
    currentDate: new Date(currentYear, currentMonth, 1),
    viewType: 'calendar',  // 明确指定为 calendar viewType
    updateColumnSort: (column: string, sortType: any, direction: SortDirection) => {
      // 统一处理所有Calendar容器 - 简化后的单一状态管理
      if (column.startsWith('calendar-')) {
        // 所有Calendar容器统一使用containerSortStates
        updateContainerSort(column, sortType, direction)
      }
      // 处理简化的容器标识映射到实际容器ID
      else if (column === 'year') {
        updateContainerSort(containerIds.year, sortType, direction)
      }
      else if (column === 'monthGoals') {
        updateContainerSort(containerIds.month, sortType, direction)
      }
      // 其他情况的容器标识
      else if (column === 'calendarDay' || column === 'calendarWeek') {
        console.warn('CalendarView: 简化容器标识需要实际容器ID:', column)
      }
      else {
        console.warn('CalendarView: 未知的容器类型:', column)
      }
    }
  })

  // 拖拽传感器配置
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  const handleDateChange = (date: Date) => {
    setSelectedDate(date)
    setCurrentYear(date.getFullYear())
    setCurrentMonth(date.getMonth())
    onDateChange?.(date)
  }

  const handleYearChange = (year: number) => {
    setCurrentYear(year)
    const newDate = new Date(selectedDate)
    newDate.setFullYear(year)
    setSelectedDate(newDate)
    onDateChange?.(newDate)
  }

  const handleMonthChange = (year: number, month: number) => {
    setCurrentYear(year)
    setCurrentMonth(month)
    const newDate = new Date(selectedDate)
    newDate.setFullYear(year)
    newDate.setMonth(month)
    setSelectedDate(newDate)
    onDateChange?.(newDate)
  }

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
          <YearlyGoalsPanel 
            year={currentYear}
            onYearChange={handleYearChange}
            containerId={containerIds.year}
            tasks={previewContainerTasks[containerIds.year]}
            sortType={yearSortState.type}
            sortDirection={yearSortState.direction}
            onSortChange={(sortType, direction) => updateContainerSort(containerIds.year, sortType, direction)}
          />
        </div>
        
        <div className="calendar-middle-section">
          <MonthlyGoalsPanel 
            year={currentYear}
            month={currentMonth}
            onMonthChange={handleMonthChange}
            containerId={containerIds.month}
            tasks={previewContainerTasks[containerIds.month]}
            sortType={monthSortState.type}
            sortDirection={monthSortState.direction}
            onSortChange={(sortType, direction) => updateContainerSort(containerIds.month, sortType, direction)}
          />
        </div>
        
        <div className="calendar-bottom-section">
          <CalendarGrid 
            year={currentYear}
            month={currentMonth}
            selectedDate={selectedDate}
            onDateChange={handleDateChange}
            containerTasks={previewContainerTasks}
            showSortMenus={true}
            sortStates={containerSortStates}
            onSortChange={(containerId, sortType, direction) => {
              // 使用持久化的容器排序状态管理
              updateContainerSort(containerId, sortType, direction)
            }}
          />
        </div>
      </div>
      <TaskDragOverlay 
        activeTask={activeTask}
        dropAnimation={dropAnimation}
      />
    </DndContext>
  )
}

CalendarView.displayName = 'CalendarView'
