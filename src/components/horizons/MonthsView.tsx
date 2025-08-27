import React, { useState } from 'react'
import { useData } from '../../contexts/DataContext'
import { useSettings } from '../../contexts/SettingsContext'
import { TaskInput } from '../common/TaskInput'
import { TaskItem } from '../common/TaskItem'
import { ViewNavigation } from '../common/ViewNavigation'
import { formatMonth, formatYear } from '../../utils/dateUtils'
import { YearColumn } from './YearColumn'

export const MonthsView: React.FC = () => {
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth() + 1) // Position current month in second column
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear())
  const { monthlyGoals, monthTasks } = useData()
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
  

  
  const getMonthData = (monthIndex: number, year: number) => {
    const monthStart = new Date(year, monthIndex, 1)
    const monthEnd = new Date(year, monthIndex + 1, 0)
    
    const monthGoals = monthlyGoals.filter(goal => {
      const goalDate = new Date(goal.targetDate)
      return goalDate >= monthStart && goalDate <= monthEnd
    })
    
    const tasksForMonth = monthTasks.filter(task => {
      // 只显示根任务（没有父任务的任务），子任务通过TaskItem递归渲染
      if (task.parentId) return false
      
      if (!task.createdAt) return false
      const taskDate = new Date(task.createdAt)
      return taskDate >= monthStart && taskDate <= monthEnd
    })
    
    return { monthGoals, tasksForMonth }
  }
  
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
    <div className="months-view">
      <div className="scrollable-columns">
        {allMonths.map((monthData) => {
          const { monthGoals, tasksForMonth } = getMonthData(monthData.monthIndex, monthData.year)
          const today = new Date()
          const isCurrentMonth = monthData.monthIndex === today.getMonth() && monthData.year === today.getFullYear()
          
          return (
            <div key={`${monthData.year}-${monthData.monthIndex}`} className={`time-column ${isCurrentMonth ? 'current-month' : ''}`}>
              <div className="column-header">
                <h3>{formatMonth(new Date(monthData.year, monthData.monthIndex), dateDisplayMode)}</h3>
                <span className="date-range">{formatYear(new Date(monthData.year, monthData.monthIndex), dateDisplayMode)}</span>
              </div>
              <div className="column-content">
                {monthGoals.map((goal) => (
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
                
                {tasksForMonth.map((task) => (
                  <TaskItem 
                    key={task.id} 
                    task={task} 
                    onTaskUpdated={() => {
                      // Force refresh of tasks for this month
                    }}
                    showDate={false}
                  />
                ))}
                
                <TaskInput 
                  placeholder="Add..."
                  defaultDate={new Date(monthData.year, monthData.monthIndex, 1)}
                  horizon="months"
                  onTaskCreated={() => {
                    // Force refresh of tasks for this month
                  }}
                />
              </div>
            </div>
          )
        })}
        
        {/* Year column using same structure as YearsView */}
        <YearColumn 
          referenceDate={secondMonthDate} 
          className="year-context-in-months"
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