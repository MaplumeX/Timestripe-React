import React from 'react'
import { useData } from '../../contexts/DataContext'
import { useSettings } from '../../contexts/SettingsContext'
import { TaskInput } from '../common/TaskInput'
import { TaskItem } from '../common/TaskItem'
import { ViewNavigation } from '../common/ViewNavigation'
import { formatYear } from '../../utils/dateUtils'

interface YearColumnProps {
  referenceDate?: Date
  title?: string
  className?: string
  onPrev?: () => void
  onToday?: () => void
  onNext?: () => void
  prevDisabled?: boolean
  nextDisabled?: boolean
  todayDisabled?: boolean
}

export const YearColumn: React.FC<YearColumnProps> = ({ 
  referenceDate, 
  title,
  className = '',
  onPrev,
  onToday,
  onNext,
  prevDisabled = false,
  nextDisabled = false,
  todayDisabled = false
}) => {
  const { yearlyGoals, lifeGoals, yearTasks } = useData()
  const { dateDisplayMode } = useSettings()
  
  // Use referenceDate if provided, otherwise use current year
  const baseDate = referenceDate || new Date()
  const year = baseDate.getFullYear()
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
    // 只显示根任务（没有父任务的任务），子任务通过TaskItem递归渲染
    if (task.parentId) return false
    
    if (!task.createdAt) return false
    const taskDate = new Date(task.createdAt)
    return taskDate >= yearStart && taskDate <= yearEnd
  })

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

  const defaultTitle = formatYear(baseDate, dateDisplayMode)

  return (
    <div className={`time-column ${className} ${onPrev && onToday && onNext ? 'year-column-with-navigation' : ''}`}>
      <div className="column-header">
        <h3>{title || defaultTitle}</h3>
        <span className="date-range">&nbsp;</span>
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
            showDate={false}
          />
        ))}
        
        <TaskInput 
          placeholder="Add..."
          defaultDate={yearStart}
          horizon="years"
          onTaskCreated={() => {
            // Force refresh of tasks for this year
          }}
        />
      </div>
      {onPrev && onToday && onNext && (
        <ViewNavigation
          onPrev={onPrev}
          onToday={onToday}
          onNext={onNext}
          todayLabel="Today"
          prevDisabled={prevDisabled}
          nextDisabled={nextDisabled}
          todayDisabled={todayDisabled}
          className="year-column-navigation"
        />
      )}
    </div>
  )
}
