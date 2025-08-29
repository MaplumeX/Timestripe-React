import React, { useState } from 'react'
import { DndContext, closestCenter, DragEndEvent } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { useData } from '../../contexts/DataContext'
import { useSettings } from '../../contexts/SettingsContext'
import { TaskInput } from '../common/TaskInput'
import { TaskItem } from '../task/TaskItem'
import { SortableTaskItem } from '../common/SortableTaskItem'
import { ViewNavigation } from '../common/ViewNavigation'
import { WeekColumn } from './WeekColumn'
import { formatDay, formatMonth } from '../../utils/dateUtils'
import { matchesTimeContext } from '../../utils/taskTimeUtils'
import { reorderTasks } from '../../utils/taskSorting'

interface DayColumnProps {
  date: Date
  isToday?: boolean
}

const DayColumn: React.FC<DayColumnProps> = ({ date, isToday }) => {
  const { dayTasks: allDayTasks, updateTask } = useData()
  const { dateDisplayMode } = useSettings()
  
  const dayTasks = allDayTasks.filter(task => {
    // 只显示根任务（没有父任务的任务），子任务通过TaskItem递归渲染
    if (task.parentId) return false
    
    // 使用计划时间匹配逻辑
    return matchesTimeContext(task, date, 'day')
  })

  // 按创建时间排序
  dayTasks.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event
    
    if (!over || active.id === over.id) {
      return
    }
    
    const reorderedTasks = reorderTasks(dayTasks, active.id as string, over.id as string)
    
    // 更新任务的创建时间以反映新的顺序
    const now = Date.now()
    for (let i = 0; i < reorderedTasks.length; i++) {
      const task = reorderedTasks[i]
      const newCreatedAt = new Date(now + i * 1000) // 每个任务间隔1秒
      await updateTask(task.id, { createdAt: newCreatedAt })
    }
  }

  return (
    <div className={`time-column ${isToday ? 'today-column' : ''}`}>
      <div className="column-header">
        <h3>{formatDay(date, dateDisplayMode)}</h3>
        <span className="date">{formatMonth(date, dateDisplayMode)} {date.getDate()}</span>
      </div>
      <div className="column-content">
        <DndContext 
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext 
            items={dayTasks.map(task => task.id)}
            strategy={verticalListSortingStrategy}
          >
            {dayTasks.map((task) => (
              <SortableTaskItem key={task.id} id={task.id}>
                <TaskItem 
                  task={task} 
                  onTaskUpdated={() => {
                    // Force refresh of tasks for this day
                  }}
                  showDate={false}
                />
              </SortableTaskItem>
            ))}
          </SortableContext>
        </DndContext>
        <TaskInput 
          placeholder="Add..."
          defaultDate={date}
          horizon="days"
          onTaskCreated={() => {
            // Force refresh of tasks for this day
          }}
        />
      </div>
    </div>
  )
}

export const DaysView: React.FC = () => {
  const [currentDate, setCurrentDate] = useState(() => {
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    return tomorrow // Position today in second column
  })
  const today = new Date()

  // Calculate days to display (current date and some surrounding days)
  const getAllDays = () => {
    const days = []
    const startDate = new Date(currentDate)
    startDate.setDate(currentDate.getDate() - 2) // Show 2 days before current
    
    for (let i = 0; i < 5; i++) { // Show 5 days total
      const date = new Date(startDate)
      date.setDate(startDate.getDate() + i)
      
      // Ensure we stay within year boundaries
      if (date >= new Date(2020, 0, 1) && date <= new Date(2050, 11, 31)) {
        days.push(date)
      }
    }
    
    // If we don't have enough days due to boundaries, adjust
    while (days.length < 5) {
      const lastDate: Date = days[days.length - 1]
      const nextDate: Date = new Date(lastDate)
      nextDate.setDate(lastDate.getDate() + 1)
      
      if (nextDate <= new Date(2050, 11, 31)) {
        days.push(nextDate)
      } else {
        break
      }
    }
    
    return days
  }

  const allDays = getAllDays()

  const goToPrev = () => {
    setCurrentDate(prevDate => {
      const newDate = new Date(prevDate)
      newDate.setDate(prevDate.getDate() - 1)
      
      // 添加年份限制
      if (newDate.getFullYear() < 2020) {
        return new Date(2020, 0, 1) // 限制最早到2020年1月1日
      }
      
      return newDate
    })
  }

  const goToToday = () => {
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    setCurrentDate(tomorrow) // Position today in second column
  }

  const goToNext = () => {
    setCurrentDate(prevDate => {
      const newDate = new Date(prevDate)
      newDate.setDate(prevDate.getDate() + 1)
      
      // 添加年份限制
      if (newDate.getFullYear() > 2050) {
        return new Date(2050, 11, 31) // 限制最晚到2050年12月31日
      }
      
      return newDate
    })
  }

  // Check if navigation buttons should be disabled
  const isPrevDisabled = currentDate <= new Date(2020, 0, 1)
  const isNextDisabled = currentDate >= new Date(2050, 11, 31)
  
  // Check if Today button should be disabled (when today is already in second column)
  const isTodayDisabled = () => {
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    
    const currentDateNormalized = new Date(currentDate)
    currentDateNormalized.setHours(0, 0, 0, 0)
    
    const tomorrowNormalized = new Date(tomorrow)
    tomorrowNormalized.setHours(0, 0, 0, 0)
    
    return currentDateNormalized.toDateString() === tomorrowNormalized.toDateString()
  }

  // Get week data for the first day (same logic as WeeksView)
  const getWeekDates = (date: Date) => {
    const weekStart = new Date(date)
    // Make Monday the start of week (getDay() returns 0 for Sunday, 1 for Monday, etc.)
    const dayOfWeek = date.getDay()
    const mondayOffset = dayOfWeek === 0 ? -6 : -(dayOfWeek - 1) // If Sunday (0), go back 6 days, otherwise go back (dayOfWeek - 1) days
    weekStart.setDate(date.getDate() + mondayOffset)
    weekStart.setHours(0, 0, 0, 0)
    
    const weekEnd = new Date(weekStart)
    weekEnd.setDate(weekStart.getDate() + 6)
    weekEnd.setHours(23, 59, 59, 999)
    
    return { weekStart, weekEnd }
  }

  const getWeekNumber = (date: Date) => {
    const startOfYear = new Date(date.getFullYear(), 0, 1)
    
    // Find first Monday of the year
    const firstDayOfWeek = startOfYear.getDay()
    const mondayOffset = firstDayOfWeek === 0 ? -6 : -(firstDayOfWeek - 1)
    const firstMonday = new Date(startOfYear)
    firstMonday.setDate(startOfYear.getDate() + mondayOffset)
    
    // Calculate week number based on Monday start
    const diff = date.getTime() - firstMonday.getTime()
    const days = Math.floor(diff / (1000 * 60 * 60 * 24))
    return Math.floor(days / 7) + 1
  }

  // const getCategoryColor = (category?: string) => {
  //   switch (category) {
  //     case 'Work': return '#007bff'
  //     case 'Personal': return '#28a745'
  //     case 'Health': return '#dc3545'
  //     case 'Learning': return '#ffc107'
  //     default: return '#6c757d'
  //   }
  // }

  // Use second day (index 1) for week context instead of first day
  const referenceDay = allDays.length > 1 ? allDays[1] : allDays[0]
  const { weekStart } = getWeekDates(referenceDay)
  const weekNumber = getWeekNumber(weekStart)
  const currentYear = referenceDay.getFullYear()

  // Check if this week is current week
  // const isCurrentWeek = (weekStart: Date, weekEnd: Date) => {
  //   const today = new Date()
  //   today.setHours(0, 0, 0, 0)
  //   
  //   const start = new Date(weekStart)
  //   start.setHours(0, 0, 0, 0)
  //   
  //   const end = new Date(weekEnd)
  //   end.setHours(23, 59, 59, 999)
  //   
  //   return today >= start && today <= end
  // }

  // const isCurrent = isCurrentWeek(weekStart, weekEnd)

  return (
    <div className="days-view">
      <div className="scrollable-columns">
        {allDays.map((date, index) => {
          const isToday = date.toDateString() === today.toDateString()
          return (
            <DayColumn 
              key={index} 
              date={date} 
              isToday={isToday}
            />
          )
        })}
        
        {/* Week column using same structure as WeeksView */}
        <WeekColumn 
          referenceDate={referenceDay} 
          title={`W${weekNumber}, ${currentYear}`}
          className="week-context-in-days"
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
  )
}