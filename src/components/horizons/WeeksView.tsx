import React, { useState } from 'react'
import { useData } from '../../contexts/DataContext'
import { TaskInput } from '../common/TaskInput'
import { TaskItem } from '../common/TaskItem'

export const WeeksView: React.FC = () => {
  const [currentDate] = useState(new Date())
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
  
  const currentWeek = getCurrentWeek(currentDate)
  const currentYear = currentDate.getFullYear()
  
  return (
    <div className="weeks-view">
      <div className="view-header">
        <h2>Weeks View</h2>
        <p>{currentYear} - Week {currentWeek} planning overview</p>
      </div>
      
      <div className="weeks-columns">
        {Array.from({ length: 12 }, (_, i) => {
          const weekNumber = currentWeek - 5 + i
          
          if (weekNumber < 1 || weekNumber > 52) {
            return (
              <div key={i} className="time-column empty-week">
                <div className="column-header">
                  <h3>Week {weekNumber}</h3>
                  <span className="date-range">Out of range</span>
                </div>
                <div className="column-content">
                  <div className="empty-state">
                    <p>No data available</p>
                  </div>
                </div>
              </div>
            )
          }
          
          const { weekGoals, tasksForWeek, weekStart, weekEnd } = getWeekData(weekNumber, currentYear)
          const isCurrentWeek = weekNumber === currentWeek
          
          return (
            <div key={i} className={`time-column ${isCurrentWeek ? 'current-week' : ''}`}>
              <div className="column-header">
                <h3>Week {weekNumber}</h3>
                <span className="date-range">
                  {weekStart.toLocaleDateString()} - {weekEnd.toLocaleDateString()}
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
    </div>
  )
}