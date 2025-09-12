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
import { sortTasksByField } from '../../utils/taskSorting'
import './CalendarView.css'
import './CalendarView.compact.css'

interface CalendarViewProps {
  selectedDate?: Date
  onDateChange?: (date: Date) => void
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  selectedDate: initialSelectedDate,
  onDateChange
}) => {
  const { yearTasks, monthTasks, updateTask, refreshData } = useData()
  const { columnSortStates, updateColumnSort, containerSortStates, updateContainerSort } = useSettings()
  const [selectedDate, setSelectedDate] = useState(initialSelectedDate || new Date())
  const [currentYear, setCurrentYear] = useState(selectedDate.getFullYear())
  const [currentMonth, setCurrentMonth] = useState(selectedDate.getMonth())

  // 防御性检查排序状态
  const monthGoalsSortState = columnSortStates.monthGoals || { type: 'createdAt', direction: 'asc' }

  // 生成容器IDs - 参考horizon模块的容器管理模式
  const containerIds = useMemo(() => ({
    year: `calendar-year-${currentYear}`,
    month: `calendar-month-${currentYear}-${currentMonth}`
  }), [currentYear, currentMonth])

  // 获取日历网格的完整任务数据
  const { dayTasks, weekTasks } = useData()
  const { containerTasks: calendarGridTasks } = useCalendarTasks({
    year: currentYear,
    month: currentMonth,
    dayTasks,
    weekTasks
  })

  // 构建完整的容器任务数据（年度+月度+日历网格）
  const containerTasks = useMemo(() => {
    const tasks: Record<string, Task[]> = {}
    
    // 年度目标任务
    const yearTasksFiltered = yearTasks.filter(task => 
      !task.parentId && task.plannedYear === currentYear
    )
    tasks[containerIds.year] = sortTasksByField(
      yearTasksFiltered, 
      columnSortStates.year.type, 
      columnSortStates.year.direction
    )

    // 月度目标任务 - 使用提取的排序状态
    const monthTasksFiltered = monthTasks.filter(task => 
      !task.parentId && 
      task.plannedYear === currentYear && 
      task.plannedMonth === (currentMonth + 1)
    )
    tasks[containerIds.month] = sortTasksByField(
      monthTasksFiltered, 
      monthGoalsSortState.type, 
      monthGoalsSortState.direction
    )
    
    // 添加日历网格的day和week容器任务
    Object.keys(calendarGridTasks).forEach(containerId => {
      tasks[containerId] = calendarGridTasks[containerId]
    })
    
    return tasks
  }, [yearTasks, monthTasks, currentYear, currentMonth, containerIds, columnSortStates, monthGoalsSortState, calendarGridTasks])

  // 时间片数据 - 用于拖拽处理
  const timeSlices = useMemo(() => [
    { id: 'year', containerId: containerIds.year, date: new Date(currentYear, 0, 1), label: '年' },
    { id: 'month', containerId: containerIds.month, date: new Date(currentYear, currentMonth, 1), label: '月' }
  ], [containerIds, currentYear, currentMonth])

  // 拖拽处理 - 参考horizon模块的拖拽模式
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
    viewType: 'dashboard',
    updateColumnSort: (column: string, sortType: any, direction: SortDirection) => {
      // 处理固定容器（年度和月度目标）
      if (column === 'year' || column === 'monthGoals') {
        updateColumnSort(column as keyof ColumnSortStates, sortType, direction)
      }
      // 处理Calendar Grid的动态容器ID（直接传递容器ID）
      else if (/^day-\d{4}-\d{1,2}-\d{1,2}$/.test(column) || /^week-\d{4}-\d{1,2}$/.test(column)) {
        console.log('CalendarView: 更新容器排序状态:', { containerId: column, sortType, direction })
        updateContainerSort(column, sortType, direction)
      }
      else {
        console.warn('CalendarView: Unknown column type for sort update:', column)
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
            sortType={columnSortStates.year.type}
            sortDirection={columnSortStates.year.direction}
            onSortChange={(sortType, direction) => updateColumnSort('year', sortType, direction)}
          />
        </div>
        
        <div className="calendar-middle-section">
          <MonthlyGoalsPanel 
            year={currentYear}
            month={currentMonth}
            containerId={containerIds.month}
            tasks={previewContainerTasks[containerIds.month]}
            sortType={monthGoalsSortState.type}
            sortDirection={monthGoalsSortState.direction}
            onSortChange={(sortType, direction) => updateColumnSort('monthGoals', sortType, direction)}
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
