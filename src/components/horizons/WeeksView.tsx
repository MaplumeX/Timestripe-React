import React, { useState } from 'react'
import { DndContext, closestCenter, DragEndEvent } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { useData } from '../../contexts/DataContext'
import { useSettings } from '../../contexts/SettingsContext'
import { TaskInput } from '../common/TaskInput'
import { TaskItem } from '../task/TaskItem'
import { SortableTaskItem } from '../common/SortableTaskItem'
import { ViewNavigation } from '../common/ViewNavigation'
import { MonthColumn } from './MonthColumn'
import { formatMonth } from '../../utils/dateUtils'
import { matchesTimeContext } from '../../utils/taskTimeUtils'
import { reorderTasks } from '../../utils/taskSorting'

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
  const { weekTasks, updateTask } = useData()
  const { dateDisplayMode } = useSettings()
  
  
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
  
    
  const getWeekData = (weekNumber: number, year: number) => {
    const { weekStart, weekEnd } = getWeekDates(weekNumber, year)
    
    const tasksForWeek = weekTasks.filter(task => {
      // 只显示根任务（没有父任务的任务），子任务通过TaskItem递归渲染
      if (task.parentId) return false
      
      // 使用计划时间匹配逻辑
      return matchesTimeContext(task, weekStart, 'week')
    })
    
    // 按创建时间排序
    tasksForWeek.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    
    return { tasksForWeek, weekStart, weekEnd }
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

  const goToPrev = () => {
    if (currentWeek <= 1) {
      if (currentYear > 2020) {
        setCurrentYear(prev => prev - 1)
        setCurrentWeek(52) // 跳到上一年的最后一周
      }
    } else {
      setCurrentWeek(prev => prev - 1)
    }
  }

  const goToToday = () => {
    setCurrentYear(new Date().getFullYear())
    const currentWeekNum = getCurrentWeekNumber()
    setCurrentWeek(currentWeekNum + 1) // Position current week in second column
  }

  const goToNext = () => {
    if (currentWeek >= 52) {
      if (currentYear < 2050) {
        setCurrentYear(prev => prev + 1)
        setCurrentWeek(1) // 跳到下一年的第一周
      }
    } else {
      setCurrentWeek(prev => prev + 1)
    }
  }

  // Check if navigation buttons should be disabled
  const isPrevDisabled = currentYear <= 2020 && currentWeek <= 1
  const isNextDisabled = currentYear >= 2050 && currentWeek >= 52
  
  // Check if Today button should be disabled (when current week is already in second column)
  const isTodayDisabled = () => {
    const today = new Date()
    const currentWeekNum = getCurrentWeekNumber()
    const currentYearNum = today.getFullYear()
    
    return currentYear === currentYearNum && currentWeek === currentWeekNum + 1
  }

  
  // 判断某个日期范围是否包含今天（类似Days View的简单判断）
  const isCurrentWeek = (weekStart: Date, weekEnd: Date) => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    
    const start = new Date(weekStart)
    start.setHours(0, 0, 0, 0)
    
    const end = new Date(weekEnd)
    end.setHours(23, 59, 59, 999)
    
    return today >= start && today <= end
  }

  // Get second week's start date for month context (index 1)
  const secondWeekInfo = allWeeks.length > 1 ? allWeeks[1] : allWeeks[0]
  const secondWeekData = secondWeekInfo ? getWeekData(secondWeekInfo.weekNumber, secondWeekInfo.year) : null
  const secondWeekStart = secondWeekData?.weekStart

  // 拖拽事件处理函数需要根据具体的周数据来创建
  const createDragEndHandler = (weekTasks: any[]) => {
    return async (event: DragEndEvent) => {
      const { active, over } = event
      
      if (!over || active.id === over.id) {
        return
      }
      
      const reorderedTasks = reorderTasks(weekTasks, active.id as string, over.id as string)
      
      // 更新任务的创建时间以反映新的顺序
      const now = Date.now()
      for (let i = 0; i < reorderedTasks.length; i++) {
        const task = reorderedTasks[i]
        const newCreatedAt = new Date(now + i * 1000) // 每个任务间隔1秒
        await updateTask(task.id, { createdAt: newCreatedAt })
      }
    }
  }

  return (
    <div className="weeks-view">
      <div className="scrollable-columns">
        {allWeeks.map((weekData) => {
          const { tasksForWeek, weekStart, weekEnd } = getWeekData(weekData.weekNumber, weekData.year)
          const isCurrent = isCurrentWeek(weekStart, weekEnd)
          
          return (
            <div key={`${weekData.year}-${weekData.weekNumber}`} className={`time-column ${isCurrent ? 'current-week' : ''}`}>
              <div className="column-header">
                <h3>W{weekData.weekNumber}, {weekData.year}</h3>
                <span className="date-range">
                  {formatMonth(weekStart, dateDisplayMode)} {weekStart.getDate()} – {formatMonth(weekEnd, dateDisplayMode)} {weekEnd.getDate()}
                </span>
              </div>
              <div className="column-content">
                <DndContext 
                  collisionDetection={closestCenter}
                  onDragEnd={createDragEndHandler(tasksForWeek)}
                >
                  <SortableContext 
                    items={tasksForWeek.map(task => task.id)}
                    strategy={verticalListSortingStrategy}
                  >
                    {tasksForWeek.map((task) => (
                      <SortableTaskItem key={task.id} id={task.id}>
                        <TaskItem 
                          task={task} 
                          onTaskUpdated={() => {
                            // Force refresh of tasks for this week
                          }}
                        />
                      </SortableTaskItem>
                    ))}
                  </SortableContext>
                </DndContext>
                
                <TaskInput 
                  placeholder="Add..."
                  defaultDate={weekStart}
                  horizon="weeks"
                  onTaskCreated={() => {
                    // Force refresh of tasks for this week
                  }}
                />
              </div>
            </div>
          )
        })}
        
        {/* Month column using same structure as MonthsView */}
        {secondWeekStart && (
          <MonthColumn 
            referenceDate={secondWeekStart} 
            className="month-context-in-weeks"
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
  )
}