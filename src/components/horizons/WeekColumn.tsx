import React from 'react'
import { useData } from '../../contexts/DataContext'
import { TaskInput } from '../common/TaskInput'
import { TaskItem } from '../common/TaskItem'

export const WeekColumn: React.FC = () => {
  const { weekTasks, weeklyGoals } = useData()
  
  const today = new Date()
  const startOfWeek = new Date(today)
  startOfWeek.setDate(today.getDate() - today.getDay())
  startOfWeek.setHours(0, 0, 0, 0)
  
  const endOfWeek = new Date(startOfWeek)
  endOfWeek.setDate(startOfWeek.getDate() + 6)
  endOfWeek.setHours(23, 59, 59, 999)
  
  const tasksForWeek = weekTasks.filter(task => {
    if (!task.dueDate) return false
    const taskDate = new Date(task.dueDate)
    return taskDate >= startOfWeek && taskDate <= endOfWeek
  })

  const getCategoryColor = (category?: string) => {
    switch (category) {
      case 'Work': return '#007bff'
      case 'Personal': return '#28a745'
      case 'Health': return '#dc3545'
      default: return '#6c757d'
    }
  }

  return (
    <div className="time-column">
      <div className="column-header">
        <h3>This Week</h3>
        <span className="date-range">
          {startOfWeek.toLocaleDateString()} - {endOfWeek.toLocaleDateString()}
        </span>
      </div>
      <div className="column-content">
        {weeklyGoals.map((goal) => (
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
            showDate={false}
          />
        ))}
        <TaskInput 
          placeholder="Add..."
          defaultDate={startOfWeek}
          horizon="weeks"
          onTaskCreated={() => {
            // Force refresh of tasks for this week
          }}
        />
      </div>
    </div>
  )
}