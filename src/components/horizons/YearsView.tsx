import React, { useState } from 'react'
import { useData } from '../../contexts/DataContext'
import { TaskInput } from '../common/TaskInput'
import { TaskItem } from '../common/TaskItem'

export const YearsView: React.FC = () => {
  const [currentDate] = useState(new Date())
  const { yearlyGoals, lifeGoals, yearTasks } = useData()
  
  const getCategoryColor = (category?: string) => {
    switch (category) {
      case 'Work': return '#007bff'
      case 'Personal': return '#28a745'
      case 'Health': return '#dc3545'
      case 'Learning': return '#ffc107'
      case 'Life': return '#6f42c1'
      default: return '#6c757d'
    }
  }
  
  const currentYear = currentDate.getFullYear()
  const startYear = currentYear - 5
  const years = Array.from({ length: 11 }, (_, i) => startYear + i)
  
  const getYearData = (year: number) => {
    const yearStart = new Date(year, 0, 1)
    const yearEnd = new Date(year, 11, 31, 23, 59, 59, 999)
    
    const yearGoals = yearlyGoals.filter(goal => {
      const goalDate = new Date(goal.targetDate)
      return goalDate >= yearStart && goalDate <= yearEnd
    })
    
    const lifeGoalsForYear = lifeGoals.filter(goal => {
      if (!goal.targetDate) return false
      const goalDate = new Date(goal.targetDate)
      return goalDate >= yearStart && goalDate <= yearEnd
    })
    
    const tasksForYear = yearTasks.filter(task => {
      if (!task.dueDate) return false
      const taskDate = new Date(task.dueDate)
      return taskDate >= yearStart && taskDate <= yearEnd
    })
    
    return { yearGoals, lifeGoalsForYear, tasksForYear }
  }
  
  return (
    <div className="years-view">
      <div className="view-header">
        <h2>Years View</h2>
        <p>Long-term planning and life goals</p>
      </div>
      
      <div className="years-columns">
        {years.map(year => {
          const { yearGoals, lifeGoalsForYear, tasksForYear } = getYearData(year)
          const isCurrentYear = year === currentYear
          
          return (
            <div key={year} className={`time-column ${isCurrentYear ? 'current-year' : ''}`}>
              <div className="column-header">
                <h3>{year}</h3>
                <span className="date-range">Annual Overview</span>
              </div>
              <div className="column-content">
                {lifeGoalsForYear.map((goal) => (
                  <div key={goal.id} className="goal-item">
                    <div className="goal-header">
                      <div className="goal-title">{goal.title}</div>
                      <div className="goal-deadline">
                        {goal.targetDate ? new Date(goal.targetDate).toLocaleDateString() : 'No deadline'}
                      </div>
                    </div>
                    <div className="goal-progress">
                      <div className="progress-bar">
                        <div 
                          className="progress-fill"
                          style={{ 
                            width: `${goal.completed ? 100 : 0}%`,
                            backgroundColor: getCategoryColor('Life')
                          }}
                        />
                      </div>
                      <div className="progress-text">
                        {goal.completed ? 'Completed' : 'In Progress'}
                      </div>
                    </div>
                    {goal.description && (
                      <div className="goal-description">
                        {goal.description}
                      </div>
                    )}
                  </div>
                ))}
                
                {yearGoals.map((goal) => (
                  <div key={goal.id} className="goal-item">
                    <div className="goal-header">
                      <div className="goal-title">{goal.title}</div>
                      <div className="goal-deadline">
                        {goal.targetDate ? new Date(goal.targetDate).toLocaleDateString() : 'No deadline'}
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
                
                {tasksForYear.map((task) => (
                  <TaskItem 
                    key={task.id} 
                    task={task} 
                    onTaskUpdated={() => {
                      // Force refresh of tasks for this year
                    }}
                    showDate={true}
                  />
                ))}
                
                <TaskInput 
                  placeholder="Add yearly goal..."
                  defaultDate={new Date(year, 0, 1)}
                  horizon="years"
                  onTaskCreated={() => {
                    // Force refresh of tasks for this year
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