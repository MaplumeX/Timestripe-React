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
import { ActiveView, Task } from '../../types'
import { SortType } from '../../utils/taskSorting'
import { DayColumn } from './DayColumn'
import { WeekColumn } from './WeekColumn'
import { MonthColumn } from './MonthColumn'
import { YearColumn } from './YearColumn'
import { HoursView } from './HoursView'
import { DaysView } from './DaysView'
import { WeeksView } from './WeeksView'
import { MonthsView } from './MonthsView'
import { YearsView } from './YearsView'
import { TaskDragOverlay } from '../common/TaskDragOverlay'
import { generateContainerIds } from '../../utils/crossColumnDrag'
import { matchesTimeContext } from '../../utils/taskTimeUtils'
import { sortTasksByField } from '../../utils/taskSorting'
import { useViewDragHandling } from '../../hooks/useViewDragHandling'
import { useHorizonsSortHandling } from '../../hooks/useHorizonsSortHandling'
import { TIME_NAVIGATION } from '../../constants/viewConstants'
import { 
  addDaysWithBoundary, 
  addMonthsWithBoundary, 
  addYearsWithBoundary, 
  isDateAtMinBoundary, 
  isDateAtMaxBoundary,
  isTodayDisabled
} from '../../utils/timeNavigationUtils'

interface HorizonsDashboardProps {
  activeView: ActiveView
}

export const HorizonsDashboard: React.FC<HorizonsDashboardProps> = ({
  activeView
}) => {
  const { dayTasks, weekTasks, monthTasks, yearTasks, updateTask, refreshData } = useData()
  const { columnSortStates, updateColumnSort } = useSettings()
  const [currentDate, setCurrentDate] = useState(() => new Date())
  
  // 简化的导航函数组
  const navigation = useMemo(() => {
    const isPrevDisabled = isDateAtMinBoundary(currentDate)
    const isNextDisabled = isDateAtMaxBoundary(currentDate)
    const todayDisabled = isTodayDisabled(currentDate, 'day')

    return {
      // Day导航
      day: {
        goToPrev: () => setCurrentDate(prev => addDaysWithBoundary(prev, -1)),
        goToNext: () => setCurrentDate(prev => addDaysWithBoundary(prev, 1)),
        isPrevDisabled,
        isNextDisabled,
        isTodayDisabled: todayDisabled
      },
      // Week导航  
      week: {
        goToPrev: () => setCurrentDate(prev => addDaysWithBoundary(prev, -7)),
        goToNext: () => setCurrentDate(prev => addDaysWithBoundary(prev, 7)),
        isPrevDisabled,
        isNextDisabled,
        isTodayDisabled: isTodayDisabled(currentDate, 'week')
      },
      // Month导航
      month: {
        goToPrev: () => setCurrentDate(prev => addMonthsWithBoundary(prev, -1)),
        goToNext: () => setCurrentDate(prev => addMonthsWithBoundary(prev, 1)),
        isPrevDisabled,
        isNextDisabled,
        isTodayDisabled: isTodayDisabled(currentDate, 'month')
      },
      // Year导航
      year: {
        goToPrev: () => setCurrentDate(prev => addYearsWithBoundary(prev.getFullYear(), -1)),
        goToNext: () => setCurrentDate(prev => addYearsWithBoundary(prev.getFullYear(), 1)),
        isPrevDisabled,
        isNextDisabled,
        isTodayDisabled: isTodayDisabled(currentDate, 'year')
      },
      // 通用今天按钮
      goToToday: () => setCurrentDate(new Date())
    }
  }, [currentDate])

  // 生成容器IDs
  const containerIds = useMemo(() => {
    const ids = generateContainerIds(currentDate)
    console.log('Generated container IDs:', ids)
    return ids
  }, [currentDate])

  // Dashboard特殊处理：手动构建容器任务（每列使用不同任务源）
  const containerTasks = useMemo(() => {
    const tasks: Record<string, Task[]> = {}
    
    // Day列 - 使用dayTasks
    const dayTasksFiltered = dayTasks.filter(task => 
      !task.parentId && matchesTimeContext(task, currentDate, 'day')
    )
    const sortedDayTasks = sortTasksByField(dayTasksFiltered, columnSortStates.day.type, columnSortStates.day.direction)
    tasks[containerIds.day] = sortedDayTasks

    // Week列 - 使用weekTasks  
    const weekTasksFiltered = weekTasks.filter(task => 
      !task.parentId && matchesTimeContext(task, currentDate, 'week')
    )
    const sortedWeekTasks = sortTasksByField(weekTasksFiltered, columnSortStates.week.type, columnSortStates.week.direction)
    tasks[containerIds.week] = sortedWeekTasks

    // Month列 - 使用monthTasks
    const monthTasksFiltered = monthTasks.filter(task => 
      !task.parentId && matchesTimeContext(task, currentDate, 'month')
    )
    const sortedMonthTasks = sortTasksByField(monthTasksFiltered, columnSortStates.month.type, columnSortStates.month.direction)
    tasks[containerIds.month] = sortedMonthTasks

    // Year列 - 使用yearTasks
    const yearTasksFiltered = yearTasks.filter(task => 
      !task.parentId && matchesTimeContext(task, currentDate, 'year')
    )
    const sortedYearTasks = sortTasksByField(yearTasksFiltered, columnSortStates.year.type, columnSortStates.year.direction)
    tasks[containerIds.year] = sortedYearTasks
    
    console.log('Dashboard: Container tasks computed with column-specific sorting:', tasks)
    return tasks
  }, [dayTasks, weekTasks, monthTasks, yearTasks, currentDate, containerIds, columnSortStates])

  // 时间片数据（用于Hook）
  const timeSlices = useMemo(() => [
    { id: 'day', containerId: containerIds.day, date: new Date(currentDate), label: '日' },
    { id: 'week', containerId: containerIds.week, date: new Date(currentDate), label: '周' },  
    { id: 'month', containerId: containerIds.month, date: new Date(currentDate), label: '月' },
    { id: 'year', containerId: containerIds.year, date: new Date(currentDate), label: '年' }
  ], [containerIds, currentDate])

  // 获取列对应的容器ID
  const getContainerIdForColumn = useCallback((columnType: string) => {
    return containerIds[columnType as keyof typeof containerIds]
  }, [containerIds])

  // 使用拖拽处理Hook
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
    currentDate,
    viewType: 'dashboard',
    updateColumnSort
  })

  // 使用HorizonsDashboard风格的排序处理Hook（修复：支持完整的三参数调用）
  const { handleSortChange } = useHorizonsSortHandling({
    previewContainerTasks,
    updateTask,
    refreshData,
    updateSort: (columnType, sortType, direction) => updateColumnSort(columnType, sortType, direction),
    getContainerIdForColumn,
    viewName: 'Dashboard'
  })

  // 拖拽传感器配置
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  const renderDashboardView = () => (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className="horizons-dashboard">
        <div className="dashboard-columns">
          <DayColumn 
            referenceDate={currentDate}
            containerId={containerIds.day}
            onPrev={navigation.day.goToPrev}
            onToday={navigation.goToToday}
            onNext={navigation.day.goToNext}
            prevDisabled={navigation.day.isPrevDisabled}
            nextDisabled={navigation.day.isNextDisabled}
            todayDisabled={navigation.day.isTodayDisabled}
            sortType={columnSortStates.day.type}
            sortDirection={columnSortStates.day.direction}
            onSortChange={(sortType, direction) => handleSortChange('day', sortType, direction)}
            tasks={previewContainerTasks[containerIds.day]}
          />
          <WeekColumn 
            referenceDate={currentDate}
            containerId={containerIds.week}
            onPrev={navigation.week.goToPrev}
            onToday={navigation.goToToday}
            onNext={navigation.week.goToNext}
            prevDisabled={navigation.week.isPrevDisabled}
            nextDisabled={navigation.week.isNextDisabled}
            todayDisabled={navigation.week.isTodayDisabled}
            sortType={columnSortStates.week.type}
            sortDirection={columnSortStates.week.direction}
            onSortChange={(sortType, direction) => handleSortChange('week', sortType, direction)}
            tasks={previewContainerTasks[containerIds.week]}
          />
          <MonthColumn 
            referenceDate={currentDate}
            containerId={containerIds.month}
            onPrev={navigation.month.goToPrev}
            onToday={navigation.goToToday}
            onNext={navigation.month.goToNext}
            prevDisabled={navigation.month.isPrevDisabled}
            nextDisabled={navigation.month.isNextDisabled}
            todayDisabled={navigation.month.isTodayDisabled}
            sortType={columnSortStates.month.type}
            sortDirection={columnSortStates.month.direction}
            onSortChange={(sortType, direction) => handleSortChange('month', sortType, direction)}
            tasks={previewContainerTasks[containerIds.month]}
          />
          <YearColumn 
            referenceDate={currentDate}
            containerId={containerIds.year}
            onPrev={navigation.year.goToPrev}
            onToday={navigation.goToToday}
            onNext={navigation.year.goToNext}
            prevDisabled={navigation.year.isPrevDisabled}
            nextDisabled={navigation.year.isNextDisabled}
            todayDisabled={navigation.year.isTodayDisabled}
            sortType={columnSortStates.year.type}
            sortDirection={columnSortStates.year.direction}
            onSortChange={(sortType, direction) => handleSortChange('year', sortType, direction)}
            tasks={previewContainerTasks[containerIds.year]}
          />
        </div>
      </div>
      <TaskDragOverlay 
        activeTask={activeTask}
        dropAnimation={dropAnimation}
      />
    </DndContext>
  )

  const renderSingleView = () => {
    switch (activeView) {
      case 'hours':
        return <div style={{ display: 'none' }}><HoursView /></div>
      case 'days':
        return <DaysView />
      case 'weeks':
        return <WeeksView />
      case 'months':
        return <MonthsView />
      case 'years':
        return <YearsView />
      default:
        return renderDashboardView()
    }
  }

  return (
    <div className="content-body">
      {activeView === 'dashboard' ? renderDashboardView() : renderSingleView()}
    </div>
  )
}