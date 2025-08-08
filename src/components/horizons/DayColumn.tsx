import React from 'react'

interface Task {
  id: string
  title: string
  completed: boolean
  time?: string
  priority?: 'low' | 'medium' | 'high'
}

export const DayColumn: React.FC = () => {
  const [tasks, setTasks] = React.useState<Task[]>([
    { id: '1', title: 'Morning meditation', completed: false, time: '07:00', priority: 'high' },
    { id: '2', title: 'Review project requirements', completed: false, time: '09:00', priority: 'medium' },
    { id: '3', title: 'Team standup meeting', completed: true, time: '10:00', priority: 'high' },
    { id: '4', title: 'Code review', completed: false, time: '14:00', priority: 'medium' },
    { id: '5', title: 'Exercise session', completed: false, time: '18:00', priority: 'low' }
  ])

  const toggleTask = (id: string) => {
    setTasks(tasks.map(task => 
      task.id === id ? { ...task, completed: !task.completed } : task
    ))
  }

  const getPriorityColor = (priority?: string) => {
    switch (priority) {
      case 'high': return '#dc3545'
      case 'medium': return '#ffc107'
      case 'low': return '#28a745'
      default: return '#6c757d'
    }
  }

  return (
    <div className="time-column">
      <div className="column-header">
        <h3>Today</h3>
        <span className="date">{new Date().toLocaleDateString()}</span>
      </div>
      <div className="column-content">
        {tasks.map((task) => (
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
              {task.time && (
                <div className="task-time">{task.time}</div>
              )}
            </div>
            {task.priority && (
              <div 
                className="task-priority"
                style={{ backgroundColor: getPriorityColor(task.priority) }}
              />
            )}
          </div>
        ))}
        <button className="add-task-btn">
          + Add task
        </button>
      </div>
    </div>
  )
}