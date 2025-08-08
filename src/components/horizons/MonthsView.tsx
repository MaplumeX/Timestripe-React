import React, { useState } from 'react'
import { useData } from '../../contexts/DataContext'
import { TaskInput } from '../common/TaskInput'
import { TaskItem } from '../common/TaskItem'
import { ViewNavigation } from '../common/ViewNavigation'

export const MonthsView: React.FC = () => {
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth() + 1) // Position current month in second column
  const [currentYear] = useState(new Date().getFullYear())
  const { monthlyGoals, monthTasks } = useData()
  
  const getCategoryColor = (category?: string) => {
    switch (category) {
      case 'Work': return '#007bff'
      case 'Personal': return '#28a745'
      case 'Health': return '#dc3545'
      case 'Learning': return '#ffc107'
      default: return '#6c757d'
    }
  }
  
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ]
  
  const getMonthData = (monthIndex: number) => {
    const monthStart = new Date(currentYear, monthIndex, 1)
    const monthEnd = new Date(currentYear, monthIndex + 1, 0)
    
    const monthGoals = monthlyGoals.filter(goal => {
      const goalDate = new Date(goal.targetDate)
      return goalDate >= monthStart && goalDate <= monthEnd
    })
    
    const tasksForMonth = monthTasks.filter(task => {
      if (!task.dueDate) return false
      const taskDate = new Date(task.dueDate)
      return taskDate >= monthStart && taskDate <= monthEnd
    })
    
    return { monthGoals, tasksForMonth }
  }
  
  // Calculate months to display
  const getAllMonths = () => {
    const monthIndices = []
    const startMonthNum = Math.max(0, currentMonth - 2) // Show 2 months before current
    
    for (let i = 0; i < 5; i++) { // Show 5 months total
      const monthIndex = startMonthNum + i
      if (monthIndex >= 0 && monthIndex < 12) {
        monthIndices.push(monthIndex)
      }
    }
    return monthIndices
  }

  const allMonths = getAllMonths()

  const goToPrev = () => {
    setCurrentMonth(prev => Math.max(0, prev - 1))
  }

  const goToToday = () => {
    setCurrentMonth(new Date().getMonth() + 1) // Position current month in second column
  }

  const goToNext = () => {
    setCurrentMonth(prev => Math.min(11, prev + 1))
  }

  // Check if navigation buttons should be disabled
  const isPrevDisabled = currentMonth <= 0
  const isNextDisabled = currentMonth >= 11

  
  return (
    <div className="months-view">
      <div className="scrollable-columns">
        {allMonths.map((monthIndex, index) => {
          const { monthGoals, tasksForMonth } = getMonthData(monthIndex)
          const today = new Date()
          const isCurrentMonth = monthIndex === today.getMonth() && currentYear === today.getFullYear()
          
          return (
            <div key={index} className={`time-column ${isCurrentMonth ? 'current-month' : ''}`}>
              <div className="column-header">
                <h3>{months[monthIndex]}</h3>
                <span className="date-range">{currentYear}</span>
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
                  defaultDate={new Date(currentYear, monthIndex, 1)}
                  horizon="months"
                  onTaskCreated={() => {
                    // Force refresh of tasks for this month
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
        todayLabel="Today"
        prevDisabled={isPrevDisabled}
        nextDisabled={isNextDisabled}
      />
    </div>
  )
}