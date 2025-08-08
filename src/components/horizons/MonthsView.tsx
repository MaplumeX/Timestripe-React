import React, { useState } from 'react'
import { useData } from '../../contexts/DataContext'
import { TaskInput } from '../common/TaskInput'
import { TaskItem } from '../common/TaskItem'

export const MonthsView: React.FC = () => {
  const [currentDate] = useState(new Date())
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
  
  const currentMonth = currentDate.getMonth()
  const currentYear = currentDate.getFullYear()
  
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
  
  return (
    <div className="months-view">
      <div className="view-header">
        <h2>Months View</h2>
        <p>{currentYear} - Monthly goals and tasks</p>
      </div>
      
      <div className="months-columns">
        {months.map((month, index) => {
          const { monthGoals, tasksForMonth } = getMonthData(index)
          const isCurrentMonth = index === currentMonth
          
          return (
            <div key={index} className={`time-column ${isCurrentMonth ? 'current-month' : ''}`}>
              <div className="column-header">
                <h3>{month}</h3>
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
                  placeholder="Add monthly goal..."
                  defaultDate={new Date(currentYear, index, 1)}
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
    </div>
  )
}