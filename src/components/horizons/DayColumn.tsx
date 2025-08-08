import React from 'react'
import { useData } from '../../contexts/DataContext'
import { TaskInput } from '../common/TaskInput'

export const DayColumn: React.FC = () => {
  const { dayTasks, updateTask } = useData()
  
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

  const toggleTask = async (id: string) => {
    const task = todayTasks.find(t => t.id === id)
    if (task) {
      await updateTask(id, { completed: !task.completed })
    }
  }

  const getPriorityColor = (priority?: string) => {
    switch (priority) {
      case 'high': return '#dc3545'
      case 'medium': return '#ffc107'
      case 'low': return '#28a745'
      default: return '#6c757d'
    }
  }

  const formatTime = (date?: Date) => {
    if (!date) return ''
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: false 
    })
  }

  return (
    <div className="time-column">
      <div className="column-header">
        <h3>Today</h3>
        <span className="date">{today.toLocaleDateString()}</span>
      </div>
      <div className="column-content">
        {todayTasks.map((task) => (
          <div key={task.id} className={`task-item ${task.completed ? 'completed' : ''}`}>
            <div className="task-checkbox">
              <input
                type="checkbox"
                checked={task.completed}
                onChange={() => toggleTask(task.id)}
              />
            </div>
            <div className="task-content">
              <div className="task-title">{task.title}</div>
              <div className="task-meta">
                {task.timeBlock && (
                  <div className="task-time">
                    {formatTime(task.timeBlock.startTime)} - {formatTime(task.timeBlock.endTime)}
                  </div>
                )}
                {task.tags.length > 0 && (
                  <div className="task-category">{task.tags[0]}</div>
                )}
              </div>
            </div>
            <div 
              className="task-priority"
              style={{ backgroundColor: getPriorityColor(task.priority) }}
            />
          </div>
        ))}
        <TaskInput 
          placeholder="Add task..."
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