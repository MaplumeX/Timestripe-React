import React, { useState } from 'react'
import { useData } from '../../contexts/DataContext'
import { useSettings } from '../../contexts/SettingsContext'
import { TaskInput } from '../common/TaskInput'
import { TaskItem } from '../common/TaskItem'
import { ViewNavigation } from '../common/ViewNavigation'
import { MonthColumn } from './MonthColumn'
import { formatMonth } from '../../utils/dateUtils'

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
  const { weeklyGoals, weekTasks } = useData()
  const { dateDisplayMode } = useSettings()
  
  const getCategoryColor = (category?: string) => {
    switch (category) {
      case 'Work': return '#007bff'
      case 'Personal': return '#28a745'
      case 'Health': return '#dc3545'
      case 'Learning': return '#ffc107'
      default: return '#6c757d'
    }
  }
  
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
    
    const weekGoals = weeklyGoals.filter(goal => {
      const goalDate = new Date(goal.targetDate)
      return goalDate >= weekStart && goalDate <= weekEnd
    })
    
    const tasksForWeek = weekTasks.filter(task => {
      // 只显示根任务（没有父任务的任务），子任务通过TaskItem递归渲染
      if (task.parentId) return false
      
      if (!task.createdAt) return false
      const taskDate = new Date(task.createdAt)
      return taskDate >= weekStart && taskDate <= weekEnd
    })
    
    return { weekGoals, tasksForWeek, weekStart, weekEnd }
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

  return (
    <div className="weeks-view">
      <div className="scrollable-columns">
        {allWeeks.map((weekData) => {
          const { weekGoals, tasksForWeek, weekStart, weekEnd } = getWeekData(weekData.weekNumber, weekData.year)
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
                {weekGoals.map((goal) => (
                  <div key={goal.id} className="goal-item">
                    <div className="goal-header">
                      <div className="goal-title">{goal.title}</div>
                      <div className="goal-deadline">
                        {new Date(goal.targetDate).toLocaleDateString()}
                      </div>
                    </div>
                    <div className="goal-progress">
                      <div className="progress-bar">
                        <div 
                          className="progress-fill"
                          style={{ 
                            width: `${goal.completed ? 100 : 0}%`,
                            backgroundColor: getCategoryColor('Work')
                          }}
                        />
                      </div>
                      <div className="progress-text">
                        {goal.completed ? 'Completed' : 'In Progress'}
                      </div>
                    </div>
                  </div>
                ))}
                
                {tasksForWeek.map((task) => (
                  <TaskItem 
                    key={task.id} 
                    task={task} 
                    onTaskUpdated={() => {
                      // Force refresh of tasks for this week
                    }}
                  />
                ))}
                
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