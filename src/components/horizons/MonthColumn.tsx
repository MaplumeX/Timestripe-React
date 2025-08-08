import React from 'react'

interface Goal {
  id: string
  title: string
  progress: number
  category: string
  deadline?: string
}

export const MonthColumn: React.FC = () => {
  const [goals] = React.useState<Goal[]>([
    { id: '1', title: 'Launch new feature', progress: 75, category: 'Work', deadline: 'Aug 30' },
    { id: '2', title: 'Read 3 books', progress: 33, category: 'Personal', deadline: 'Aug 31' },
    { id: '3', title: 'Exercise 20 times', progress: 60, category: 'Health', deadline: 'Aug 31' },
    { id: '4', title: 'Complete online course', progress: 25, category: 'Learning', deadline: 'Sep 15' }
  ])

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
        <span className="date-range">August 2024</span>
      </div>
      <div className="column-content">
        {goals.map((goal) => (
          <div key={goal.id} className="goal-item">
            <div className="goal-header">
              <div className="goal-title">{goal.title}</div>
              {goal.deadline && (
                <div className="goal-deadline">{goal.deadline}</div>
              )}
            </div>
            <div className="goal-progress">
              <div className="progress-bar">
                <div 
                  className="progress-fill"
                  style={{ 
                    width: `${goal.progress}%`,
                    backgroundColor: getCategoryColor(goal.category)
                  }}
                />
              </div>
              <div className="progress-text">{goal.progress}%</div>
            </div>
            <div className="goal-category">
              <span 
                className="category-tag"
                style={{ backgroundColor: getCategoryColor(goal.category) }}
              >
                {goal.category}
              </span>
            </div>
          </div>
        ))}
        <button className="add-task-btn">
          + Add monthly goal
        </button>
      </div>
    </div>
  )
}