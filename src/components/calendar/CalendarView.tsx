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
import { useSettings } from '../../contexts/SettingsContext'
import { Task } from '../../types'
import { YearlyGoalsPanel } from './YearlyGoalsPanel'
import { MonthlyGoalsPanel } from './MonthlyGoalsPanel'
import { CalendarGrid } from './CalendarGrid'
import { TaskDragOverlay } from '../common/TaskDragOverlay'
import { useViewDragHandling } from '../../hooks/useViewDragHandling'
import { matchesTimeContext, getWeekNumber } from '../../utils/taskTimeUtils'
import { sortTasksByField } from '../../utils/taskSorting'
import './CalendarView.css'

interface CalendarViewProps {
  selectedDate?: Date
  onDateChange?: (date: Date) => void
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  selectedDate: initialSelectedDate,
  onDateChange
}) => {
  const { yearTasks, monthTasks, weekTasks, dayTasks, updateTask, refreshData } = useData()
  const { updateColumnSort } = useSettings()
  const [selectedDate, setSelectedDate] = useState(initialSelectedDate || new Date())
  const [currentYear, setCurrentYear] = useState(selectedDate.getFullYear())
  const [currentMonth, setCurrentMonth] = useState(selectedDate.getMonth())

  // 生成容器IDs - 参考horizon模块的容器管理模式
  const containerIds = useMemo(() => ({
    year: `calendar-year-${currentYear}`,
    month: `calendar-month-${currentYear}-${currentMonth}`
  }), [currentYear, currentMonth])

  // 构建容器任务数据 - 参考HorizonsDashboard的任务管理模式
  const containerTasks = useMemo(() => {
    const tasks: Record<string, Task[]> = {}
    
    // 年度目标任务
    const yearTasksFiltered = yearTasks.filter(task => 
      !task.parentId && task.plannedYear === currentYear
    )
    tasks[containerIds.year] = sortTasksByField(yearTasksFiltered, 'createdAt', 'asc')

    // 月度目标任务
    const monthTasksFiltered = monthTasks.filter(task => 
      !task.parentId && 
      task.plannedYear === currentYear && 
      task.plannedMonth === (currentMonth + 1)
    )
    tasks[containerIds.month] = sortTasksByField(monthTasksFiltered, 'createdAt', 'asc')
    
    // 日历网格任务 - 为每个日期和周生成容器任务
    const firstDayOfMonth = new Date(currentYear, currentMonth, 1)
    const startDate = new Date(firstDayOfMonth)
    const dayOfWeek = (firstDayOfMonth.getDay() + 6) % 7
    startDate.setDate(startDate.getDate() - dayOfWeek)
    
    // 生成6周的日期任务数据
    const current = new Date(startDate)
    for (let week = 0; week < 6; week++) {
      // 计算当前周的开始日期和周数
      const weekStartDate = new Date(current)
      const weekNumber = getWeekNumber(weekStartDate)
      const weekContainerId = `week-${weekStartDate.getFullYear()}-${weekNumber}`
      
      // 为这一周添加周任务
      if (!tasks[weekContainerId]) {
        const weekTasksFiltered = weekTasks.filter(task => 
          !task.parentId && 
          task.plannedYear === weekStartDate.getFullYear() &&
          task.plannedWeek === weekNumber
        )
        tasks[weekContainerId] = sortTasksByField(weekTasksFiltered, 'createdAt', 'asc')
      }
      
      for (let day = 0; day < 7; day++) {
        const currentDateCopy = new Date(current)
        const containerId = `day-${currentDateCopy.getFullYear()}-${currentDateCopy.getMonth()}-${currentDateCopy.getDate()}`
        
        const dayTasksFiltered = dayTasks.filter(task => 
          !task.parentId && matchesTimeContext(task, currentDateCopy, 'day')
        )
        tasks[containerId] = sortTasksByField(dayTasksFiltered, 'createdAt', 'asc')
        
        current.setDate(current.getDate() + 1)
      }
      // 检查是否需要继续（与CalendarGrid的逻辑保持一致）
      if (week > 0 && current.getMonth() !== currentMonth && current > firstDayOfMonth) {
        break
      }
    }
    
    return tasks
  }, [yearTasks, monthTasks, weekTasks, dayTasks, currentYear, currentMonth, containerIds])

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
    updateColumnSort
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

  const handleMonthChange = (month: number) => {
    let targetYear = currentYear
    
    // 处理跨年的月份变化
    if (month < 0) {
      targetYear = currentYear - 1
      month = 11
    } else if (month > 11) {
      targetYear = currentYear + 1
      month = 0
    }
    
    setCurrentMonth(month)
    setCurrentYear(targetYear)
    
    const newDate = new Date(selectedDate)
    newDate.setFullYear(targetYear)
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
          />
        </div>
        
        <div className="calendar-middle-section">
          <MonthlyGoalsPanel 
            year={currentYear}
            month={currentMonth}
            onMonthChange={handleMonthChange}
            containerId={containerIds.month}
            tasks={previewContainerTasks[containerIds.month]}
          />
        </div>
        
        <div className="calendar-bottom-section">
          <CalendarGrid 
            year={currentYear}
            month={currentMonth}
            selectedDate={selectedDate}
            onDateChange={handleDateChange}
            containerTasks={previewContainerTasks}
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