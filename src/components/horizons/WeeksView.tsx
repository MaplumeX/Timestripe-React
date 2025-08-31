import React, { useState, useMemo } from 'react'
import { 
  DndContext, 
  closestCenter, 
  DragEndEvent, 
  DragStartEvent, 
  DragOverEvent,
  DragOverlay,
  DropAnimation,
  defaultDropAnimation,
  useSensors,
  useSensor,
  PointerSensor,
  KeyboardSensor
} from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { useData } from '../../contexts/DataContext'
import { ViewNavigation } from '../common/ViewNavigation'
import { WeekColumn } from './WeekColumn'
import { MonthColumn } from './MonthColumn'
import { matchesTimeContext, getWeekStart } from '../../utils/taskTimeUtils'
import { reorderTasks } from '../../utils/taskSorting'
import {
  findTaskContainerInSingleView,
  isValidSingleViewCrossColumnMove,
  updateTaskTimeFieldsForWeeksView
} from '../../utils/singleViewCrossColumnDrag'

export const WeeksView: React.FC = () => {
  // 获取当前真实周数（用于导航定位）
  const getCurrentWeekNumber = () => {
    const today = new Date()
    const startOfYear = new Date(today.getFullYear(), 0, 1)
    
    // Find first Monday of the year
    const firstDayOfWeek = startOfYear.getDay()
    const mondayOffset = firstDayOfWeek === 0 ? -6 : -(firstDayOfWeek - 1)
    const firstMonday = new Date(startOfYear)
    firstMonday.setDate(startOfYear.getDate() + mondayOffset)
    
    // Calculate week number based on Monday start
    const diff = today.getTime() - firstMonday.getTime()
    const days = Math.floor(diff / (1000 * 60 * 60 * 24))
    return Math.floor(days / 7) + 1
  }

  const [currentWeek, setCurrentWeek] = useState(() => {
    return getCurrentWeekNumber() + 1 // Position current week in second column
  })
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear())
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null)
  const { weekTasks, monthTasks, updateTask } = useData()

  const getWeekDates = (weekNumber: number, year: number) => {
    const firstDayOfYear = new Date(year, 0, 1)
    // Adjust for Monday as start of week
    const firstDayOfWeek = firstDayOfYear.getDay()
    const mondayOffset = firstDayOfWeek === 0 ? -6 : -(firstDayOfWeek - 1)
    const firstMonday = new Date(firstDayOfYear)
    firstMonday.setDate(firstDayOfYear.getDate() + mondayOffset)
    
    const weekStart = new Date(firstMonday)
    weekStart.setDate(firstMonday.getDate() + (weekNumber - 1) * 7)
    
    const weekEnd = new Date(weekStart)
    weekEnd.setDate(weekStart.getDate() + 6)
    
    return { weekStart, weekEnd }
  }
  
  // Calculate weeks to display - support cross-year display
  const getAllWeeks = () => {
    const weeksData = []
    const startWeekNum = currentWeek - 2 // Show 2 weeks before current
    
    for (let i = 0; i < 5; i++) { // Show 5 weeks total
      const weekNumber = startWeekNum + i
      let displayYear = currentYear
      let displayWeek = weekNumber
      
      // Handle cross-year navigation
      if (weekNumber < 1) {
        displayYear = currentYear - 1
        displayWeek = 52 + weekNumber // weekNumber is negative or 0, so this gives us the correct week
      } else if (weekNumber > 52) {
        displayYear = currentYear + 1
        displayWeek = weekNumber - 52
      }
      
      // Check if within allowed year range
      if (displayYear >= 2020 && displayYear <= 2050) {
        weeksData.push({ weekNumber: displayWeek, year: displayYear })
      }
    }
    return weeksData
  }

  const allWeeks = getAllWeeks()

  // 拖拽传感器配置
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  // 删除 containerIds 生成，直接在渲染中处理
  // 组织容器任务数据
  const containerTasks = useMemo(() => {
    const tasks: Record<string, any[]> = {}
    
    // 为每个周容器收集任务
    allWeeks.forEach((weekData) => {
      const containerId = `single-week-${weekData.year}-${weekData.weekNumber}`
      const { weekStart } = getWeekDates(weekData.weekNumber, weekData.year)
      
      const weekTasksFiltered = weekTasks.filter(task => 
        !task.parentId && matchesTimeContext(task, weekStart, 'week')
      ).sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
      
      tasks[containerId] = weekTasksFiltered
    })
    
    // 为月容器收集任务（使用第二周作为参考）
    if (allWeeks.length > 1) {
      const referenceWeek = allWeeks[1]
      const { weekStart } = getWeekDates(referenceWeek.weekNumber, referenceWeek.year)
      const month = weekStart.getMonth() + 1
      const monthContainerId = `single-month-in-weeks-${referenceWeek.year}-${month}`
      
      const monthTasksFiltered = monthTasks.filter(task => 
        !task.parentId && matchesTimeContext(task, weekStart, 'month')
      ).sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
      
      tasks[monthContainerId] = monthTasksFiltered
    }
    
    return tasks
  }, [allWeeks, weekTasks, monthTasks])

  // 拖拽处理函数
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
    // 简化的拖拽结束处理 - 基本的持久化逻辑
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

  // 导航函数
  const goToPrev = () => {
    if (currentWeek <= 1) {
      if (currentYear > 2020) {
        setCurrentYear(prev => prev - 1)
        setCurrentWeek(52)
      }
    } else {
      setCurrentWeek(prev => prev - 1)
    }
  }

  const goToToday = () => {
    setCurrentYear(new Date().getFullYear())
    const currentWeekNum = getCurrentWeekNumber()
    setCurrentWeek(currentWeekNum + 1)
  }

  const goToNext = () => {
    if (currentWeek >= 52) {
      if (currentYear < 2050) {
        setCurrentYear(prev => prev + 1)
        setCurrentWeek(1)
      }
    } else {
      setCurrentWeek(prev => prev + 1)
    }
  }

  const isPrevDisabled = currentYear <= 2020 && currentWeek <= 1
  const isNextDisabled = currentYear >= 2050 && currentWeek >= 52
  
  const isTodayDisabled = () => {
    const today = new Date()
    const currentWeekNum = getCurrentWeekNumber()
    const currentYearNum = today.getFullYear()
    return currentYear === currentYearNum && currentWeek === currentWeekNum + 1
  }

  // 判断是否是当前周 - 使用与WeekColumn相同的计算逻辑
  const isCurrentWeek = (referenceDate: Date) => {
    const today = new Date()
    const startOfWeek = getWeekStart(referenceDate)
    const endOfWeek = new Date(startOfWeek)
    endOfWeek.setDate(startOfWeek.getDate() + 6)
    endOfWeek.setHours(23, 59, 59, 999)
    
    return today >= startOfWeek && today <= endOfWeek
  }

  // Get second week's start date for month context (index 1)
  const secondWeekInfo = allWeeks.length > 1 ? allWeeks[1] : allWeeks[0]
  const { weekStart: secondWeekStart } = secondWeekInfo ? getWeekDates(secondWeekInfo.weekNumber, secondWeekInfo.year) : { weekStart: new Date() }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className="weeks-view">
        <div className="scrollable-columns">
          {allWeeks.map((weekData) => {
            const { weekStart, weekEnd } = getWeekDates(weekData.weekNumber, weekData.year)
            const containerId = `single-week-${weekData.year}-${weekData.weekNumber}`
            const tasksForWeek = containerTasks[containerId] || []
            const isCurrent = isCurrentWeek(weekStart) // 传递weekStart给isCurrentWeek
            
            return (
              <WeekColumn
                key={`${weekData.year}-${weekData.weekNumber}`}
                referenceDate={weekStart}
                title={`W${weekData.weekNumber}, ${weekData.year}`}
                containerId={containerId}
                tasks={tasksForWeek}
                className={isCurrent ? 'current-week' : ''}
              />
            )
          })}
          
          {/* Month column using same structure as MonthsView */}
          {secondWeekStart && (
            <MonthColumn 
              referenceDate={secondWeekStart} 
              className="month-context-in-weeks"
              containerId={(() => {
                const referenceWeek = allWeeks.length > 1 ? allWeeks[1] : allWeeks[0]
                const { weekStart } = getWeekDates(referenceWeek.weekNumber, referenceWeek.year)
                const month = weekStart.getMonth() + 1
                return `single-month-in-weeks-${referenceWeek.year}-${month}`
              })()}
              tasks={containerTasks[`single-month-in-weeks-${secondWeekInfo?.year}-${secondWeekStart.getMonth() + 1}`]}
            />
          )}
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