import React, { useState } from 'react'
import { useData } from '../../contexts/DataContext'
import { TaskInput } from '../common/TaskInput'
import { TaskItem } from '../common/TaskItem'
import { ViewNavigation } from '../common/ViewNavigation'

export const WeeksView: React.FC = () => {
  const [currentWeek, setCurrentWeek] = useState(() => {
    const today = new Date()
    const startOfYear = new Date(today.getFullYear(), 0, 1)
    const diff = today.getTime() - startOfYear.getTime()
    const days = Math.floor(diff / (1000 * 60 * 60 * 24))
    return Math.ceil((days + startOfYear.getDay() + 1) / 7)
  })
  const [currentYear] = useState(new Date().getFullYear())
  const { weeklyGoals, weekTasks } = useData()
  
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
    const daysOffset = (weekNumber - 1) * 7 - firstDayOfYear.getDay()
    const weekStart = new Date(firstDayOfYear)
    weekStart.setDate(firstDayOfYear.getDate() + daysOffset)
    
    const weekEnd = new Date(weekStart)
    weekEnd.setDate(weekStart.getDate() + 6)
    
    return { weekStart, weekEnd }
  }
  
  const getCurrentWeek = (date: Date) => {
    const startOfYear = new Date(date.getFullYear(), 0, 1)
    const diff = date.getTime() - startOfYear.getTime()
    const days = Math.floor(diff / (1000 * 60 * 60 * 24))
    return Math.ceil((days + startOfYear.getDay() + 1) / 7)
  }
  
  const getWeekData = (weekNumber: number, year: number) => {
    const { weekStart, weekEnd } = getWeekDates(weekNumber, year)
    
    const weekGoals = weeklyGoals.filter(goal => {
      const goalDate = new Date(goal.targetDate)
      return goalDate >= weekStart && goalDate <= weekEnd
    })
    
    const tasksForWeek = weekTasks.filter(task => {
      if (!task.dueDate) return false
      const taskDate = new Date(task.dueDate)
      return taskDate >= weekStart && taskDate <= weekEnd
    })
    
    return { weekGoals, tasksForWeek, weekStart, weekEnd }
  }
  
  // Calculate weeks to display
  const getAllWeeks = () => {
    const weeks = []
    const startWeekNum = Math.max(1, currentWeek - 2) // Show 2 weeks before current
    
    for (let i = 0; i < 5; i++) { // Show 5 weeks total
      const weekNumber = startWeekNum + i
      if (weekNumber >= 1 && weekNumber <= 52) {
        weeks.push(weekNumber)
      }
    }
    return weeks
  }

  const allWeeks = getAllWeeks()

  const goToPrev = () => {
    setCurrentWeek(prev => Math.max(1, prev - 1))
  }

  const goToToday = () => {
    const today = new Date()
    const startOfYear = new Date(today.getFullYear(), 0, 1)
    const diff = today.getTime() - startOfYear.getTime()
    const days = Math.floor(diff / (1000 * 60 * 60 * 24))
    setCurrentWeek(Math.ceil((days + startOfYear.getDay() + 1) / 7))
  }

  const goToNext = () => {
    setCurrentWeek(prev => Math.min(52, prev + 1))
  }

  // Check if navigation buttons should be disabled
  const isPrevDisabled = currentWeek <= 1
  const isNextDisabled = currentWeek >= 52

  
  return (
    <div className="weeks-view">
      <div className="scrollable-columns">
        {allWeeks.map((weekNumber, index) => {
          const { weekGoals, tasksForWeek, weekStart, weekEnd } = getWeekData(weekNumber, currentYear)
          const today = new Date()
          const isCurrentWeek = weekStart <= today && today <= weekEnd && currentYear === today.getFullYear()
          
          return (
            <div key={index} className={`time-column ${isCurrentWeek ? 'current-week' : ''}`}>
              <div className="column-header">
                <h3>W{weekNumber}, {currentYear}</h3>
                <span className="date-range">
                  {weekStart.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })} – {weekEnd.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}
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
                    showDate={true}
                  />
                ))}
                
                <TaskInput 
                  placeholder="Add weekly goal..."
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
      </div>

      <ViewNavigation
        onPrev={goToPrev}
        onToday={goToToday}
        onNext={goToNext}
        todayLabel="Current Week"
        prevDisabled={isPrevDisabled}
        nextDisabled={isNextDisabled}
      />
    </div>
  )
}