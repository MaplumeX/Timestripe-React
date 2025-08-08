import React from 'react'

interface Task {
  id: string
  title: string
  completed: boolean
  day?: string
  category?: string
}

export const WeekColumn: React.FC = () => {
  const [tasks, setTasks] = React.useState<Task[]>([
    { id: '1', title: 'Complete project proposal', completed: false, day: 'Mon', category: 'Work' },
    { id: '2', title: 'Grocery shopping', completed: true, day: 'Tue', category: 'Personal' },
    { id: '3', title: 'Doctor appointment', completed: false, day: 'Wed', category: 'Health' },
    { id: '4', title: 'Client presentation', completed: false, day: 'Thu', category: 'Work' },
    { id: '5', title: 'Weekend planning', completed: false, day: 'Fri', category: 'Personal' }
  ])

  const toggleTask = (id: string) => {
    setTasks(tasks.map(task => 
      task.id === id ? { ...task, completed: !task.completed } : task
    ))
  }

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
        <span className="date-range">Aug 5 - Aug 11</span>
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
              <div className="task-meta">
                {task.day && (
                  <span className="task-day">{task.day}</span>
                )}
                {task.category && (
                  <span 
                    className="task-category"
                    style={{ backgroundColor: getCategoryColor(task.category) }}
                  >
                    {task.category}
                  </span>
                )}
              </div>
            </div>
          </div>
        ))}
        <button className="add-task-btn">
          + Add weekly goal
        </button>
      </div>
    </div>
  )
}