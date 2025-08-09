import React from 'react'
import { useData } from '../../contexts/DataContext'
import { TaskInput } from '../common/TaskInput'
import { TaskItem } from '../common/TaskItem'

export const DayColumn: React.FC = () => {
  const { dayTasks } = useData()
  
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  
  const tomorrow = new Date(today)
  tomorrow.setDate(tomorrow.getDate() + 1)
  
  const todayTasks = dayTasks.filter(task => {
    if (!task.dueDate) return false
    const taskDate = new Date(task.dueDate)
    taskDate.setHours(0, 0, 0, 0)
    return taskDate.getTime() === today.getTime()
  })

  return (
    <div className="time-column">
      <div className="column-header">
        <h3>Today</h3>
        <span className="date">{today.toLocaleDateString()}</span>
      </div>
      <div className="column-content">
        {todayTasks.map((task) => (
          <TaskItem 
            key={task.id} 
            task={task} 
            onTaskUpdated={() => {
              // Force refresh of tasks for today
            }}
            showDate={false}
          />
        ))}
        <TaskInput 
          placeholder="Add..."
          defaultDate={today}
          horizon="days"
          onTaskCreated={() => {
            // Force refresh of tasks for today
          }}
        />
      </div>
    </div>
  )
}