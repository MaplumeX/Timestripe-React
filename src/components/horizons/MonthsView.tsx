import React, { useState, useMemo } from 'react'
import { 
  DndContext, 
  closestCenter, 
  DragEndEvent, 
  DragStartEvent, 
  DragOverEvent,
  DragOverlay,
  useSensors,
  useSensor,
  PointerSensor,
  KeyboardSensor
} from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { useData } from '../../contexts/DataContext'
import { ViewNavigation } from '../common/ViewNavigation'
import { MonthColumn } from './MonthColumn'
import { YearColumn } from './YearColumn'
import { matchesTimeContext } from '../../utils/taskTimeUtils'

export const MonthsView: React.FC = () => {
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth() + 1) // Position current month in second column
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear())
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null)
  const { monthTasks, yearTasks, updateTask } = useData()
  
  // Calculate months to display - support cross-year display
  const getAllMonths = () => {
    const monthsData = []
    const startMonthNum = currentMonth - 2 // Show 2 months before current
    
    for (let i = 0; i < 5; i++) { // Show 5 months total
      const monthIndex = startMonthNum + i
      let displayYear = currentYear
      let displayMonth = monthIndex
      
      // Handle cross-year navigation
      if (monthIndex < 0) {
        displayYear = currentYear - 1
        displayMonth = 12 + monthIndex // monthIndex is negative, so this gives us the correct month
      } else if (monthIndex >= 12) {
        displayYear = currentYear + 1
        displayMonth = monthIndex - 12
      }
      
      // Check if within allowed year range
      if (displayYear >= 2020 && displayYear <= 2050) {
        monthsData.push({ monthIndex: displayMonth, year: displayYear })
      }
    }
    return monthsData
  }

  const allMonths = getAllMonths()

  // 拖拽传感器配置
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  // 组织容器任务数据
  const containerTasks = useMemo(() => {
    const tasks: Record<string, any[]> = {}
    
    // 为每个月容器收集任务
    allMonths.forEach((monthData) => {
      const month = monthData.monthIndex + 1 // 转换为1-12
      const containerId = `single-month-${monthData.year}-${month}`
      
      const monthTasksFiltered = monthTasks.filter(task => 
        !task.parentId && matchesTimeContext(task, new Date(monthData.year, monthData.monthIndex, 1), 'month')
      ).sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
      
      tasks[containerId] = monthTasksFiltered
    })
    
    // 为年容器收集任务（使用第二月作为参考）
    if (allMonths.length > 1) {
      const referenceMonth = allMonths[1]
      const yearContainerId = `single-year-in-months-${referenceMonth.year}`
      
      const yearTasksFiltered = yearTasks.filter(task => 
        !task.parentId && matchesTimeContext(task, new Date(referenceMonth.year, 0, 1), 'year')
      ).sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
      
      tasks[yearContainerId] = yearTasksFiltered
    }
    
    return tasks
  }, [allMonths, monthTasks, yearTasks])

  // 拖拽处理函数 - 简化版本
  const handleDragStart = ({ active }: DragStartEvent) => {
    setActiveTaskId(active.id as string)
  }

  const handleDragOver = ({ active, over }: DragOverEvent) => {
    if (!over) return
    // 简化的悬停处理
  }

  const handleDragEnd = async ({ active, over }: DragEndEvent) => {
    if (!over) {
      setActiveTaskId(null)
      return
    }
    // 简化的拖拽结束处理
    setActiveTaskId(null)
  }

  // 获取活动任务
  const activeTask = useMemo(() => {
    if (!activeTaskId) return null
    for (const tasks of Object.values(containerTasks)) {
      const task = tasks.find(t => t.id === activeTaskId)
      if (task) return task
    }
    return null
  }, [activeTaskId, containerTasks])

  const goToPrev = () => {
    if (currentMonth <= 0) {
      if (currentYear > 2020) {
        setCurrentYear(prev => prev - 1)
        setCurrentMonth(11) // 跳到上一年的12月
      }
    } else {
      setCurrentMonth(prev => prev - 1)
    }
  }

  const goToToday = () => {
    setCurrentYear(new Date().getFullYear())
    setCurrentMonth(new Date().getMonth() + 1) // Position current month in second column
  }

  const goToNext = () => {
    if (currentMonth >= 11) {
      if (currentYear < 2050) {
        setCurrentYear(prev => prev + 1)
        setCurrentMonth(0) // 跳到下一年的1月
      }
    } else {
      setCurrentMonth(prev => prev + 1)
    }
  }

  // Check if navigation buttons should be disabled
  const isPrevDisabled = currentYear <= 2020 && currentMonth <= 0
  const isNextDisabled = currentYear >= 2050 && currentMonth >= 11
  
  // Check if Today button should be disabled (when current month is already in second column)
  const isTodayDisabled = () => {
    const today = new Date()
    const currentMonthNum = today.getMonth()
    const currentYearNum = today.getFullYear()
    
    return currentYear === currentYearNum && currentMonth === currentMonthNum + 1
  }

  // Get second month's date for year context (index 1)
  const secondMonthData = allMonths.length > 1 ? allMonths[1] : allMonths[0]
  const secondMonthDate = secondMonthData ? new Date(secondMonthData.year, secondMonthData.monthIndex, 1) : new Date()

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className="months-view">
        <div className="scrollable-columns">
          {allMonths.map((monthData) => {
            const month = monthData.monthIndex + 1 // 转换为1-12
            const containerId = `single-month-${monthData.year}-${month}`
            const tasksForMonth = containerTasks[containerId] || []
            const today = new Date()
            const isCurrentMonth = monthData.monthIndex === today.getMonth() && monthData.year === today.getFullYear()
            
            return (
              <MonthColumn
                key={`${monthData.year}-${monthData.monthIndex}`}
                referenceDate={new Date(monthData.year, monthData.monthIndex, 1)}
                containerId={containerId}
                tasks={tasksForMonth}
                className={isCurrentMonth ? 'current-month' : ''}
              />
            )
          })}
          
          {/* Year column using same structure as YearsView */}
          <YearColumn 
            referenceDate={secondMonthDate} 
            className="year-context-in-months"
            containerId={`single-year-in-months-${secondMonthData?.year}`}
            tasks={containerTasks[`single-year-in-months-${secondMonthData?.year}`]}
          />
        </div>

        <ViewNavigation
          onPrev={goToPrev}
          onToday={goToToday}
          onNext={goToNext}
          todayLabel="Today"
          prevDisabled={isPrevDisabled}
          nextDisabled={isNextDisabled}
          todayDisabled={isTodayDisabled()}
        />
      </div>
      
      <DragOverlay>
        {activeTask ? (
          <div className="task-item" style={{ 
            padding: '6px 1px',
            backgroundColor: activeTask.backgroundColor || '#f1f3f4',
            border: '1px solid transparent',
            borderRadius: '6px',
            cursor: 'grabbing',
            display: 'flex',
            alignItems: 'flex-start',
            minWidth: '200px',
            boxSizing: 'border-box'
          }}>
            <div className="drag-handle" style={{ opacity: 1, color: '#374151' }}>⋮⋮</div>
            <div className="task-hierarchy-controls"><div className="hierarchy-spacer" /></div>
            <div className="task-checkbox">
              <input type="checkbox" checked={activeTask.completed} readOnly />
            </div>
            <div className="task-content">
              <div className="task-title">{activeTask.title}</div>
              {activeTask.description && (
                <div className="task-description">{activeTask.description}</div>
              )}
            </div>
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  )
}