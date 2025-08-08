import React from 'react'
import { useData } from '../../contexts/DataContext'
import { TaskInput } from '../common/TaskInput'
import { TaskItem } from '../common/TaskItem'

export const MonthColumn: React.FC = () => {
  const { monthlyGoals, monthTasks } = useData()
  
  const today = new Date()
  const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1)
  const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0)
  
  const currentMonthGoals = monthlyGoals.filter(goal => {
    const goalDate = new Date(goal.targetDate)
    return goalDate >= startOfMonth && goalDate <= endOfMonth
  })

  const tasksForMonth = monthTasks.filter(task => {
    if (!task.dueDate) return false
    const taskDate = new Date(task.dueDate)
    return taskDate >= startOfMonth && taskDate <= endOfMonth
  })

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'Work': return '#007bff'
      case 'Personal': return '#28a745'
      case 'Health': return '#dc3545'
      case 'Learning': return '#ffc107'
      default: return '#6c757d'
    }
  }

  return (
    <div className="time-column">
      <div className="column-header">
        <h3>This Month</h3>
        <span className="date-range">
          {today.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
        </span>
      </div>
      <div className="column-content">
        {currentMonthGoals.map((goal) => (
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
          defaultDate={startOfMonth}
          horizon="months"
          onTaskCreated={() => {
            // Force refresh of tasks for this month
          }}
        />
      </div>
    </div>
  )
}