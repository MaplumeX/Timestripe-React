import React from 'react'
import { useData } from '../../contexts/DataContext'
import { useSettings } from '../../contexts/SettingsContext'
import { TaskInput } from '../common/TaskInput'
import { TaskItem } from '../common/TaskItem'
import { ViewNavigation } from '../common/ViewNavigation'
import { formatMonth } from '../../utils/dateUtils'

interface WeekColumnProps {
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

export const WeekColumn: React.FC<WeekColumnProps> = ({ 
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
  const { weekTasks, weeklyGoals } = useData()
  const { dateDisplayMode } = useSettings()
  
  // Use referenceDate if provided, otherwise use today
  const baseDate = referenceDate || new Date()
  const startOfWeek = new Date(baseDate)
  // Make Monday the start of week (getDay() returns 0 for Sunday, 1 for Monday, etc.)
  const dayOfWeek = baseDate.getDay()
  const mondayOffset = dayOfWeek === 0 ? -6 : -(dayOfWeek - 1) // If Sunday (0), go back 6 days, otherwise go back (dayOfWeek - 1) days
  startOfWeek.setDate(baseDate.getDate() + mondayOffset)
  startOfWeek.setHours(0, 0, 0, 0)
  
  const endOfWeek = new Date(startOfWeek)
  endOfWeek.setDate(startOfWeek.getDate() + 6)
  endOfWeek.setHours(23, 59, 59, 999)
  
  const tasksForWeek = weekTasks.filter(task => {
    // 只显示根任务（没有父任务的任务），子任务通过TaskItem递归渲染
    if (task.parentId) return false
    
    if (!task.createdAt) return false
    const taskDate = new Date(task.createdAt)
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

  // Get week number for display
  const getWeekNumber = (date: Date) => {
    const startOfYear = new Date(date.getFullYear(), 0, 1)
    
    // Find first Monday of the year
    const firstDayOfWeek = startOfYear.getDay()
    const mondayOffset = firstDayOfWeek === 0 ? -6 : -(firstDayOfWeek - 1)
    const firstMonday = new Date(startOfYear)
    firstMonday.setDate(startOfYear.getDate() + mondayOffset)
    
    // Calculate week number based on Monday start
    const diff = date.getTime() - firstMonday.getTime()
    const days = Math.floor(diff / (1000 * 60 * 60 * 24))
    return Math.floor(days / 7) + 1
  }

  const weekNumber = getWeekNumber(startOfWeek)
  const defaultTitle = `W${weekNumber}, ${baseDate.getFullYear()}`

  return (
    <div className={`time-column ${className} ${onPrev && onToday && onNext ? 'week-column-with-navigation' : ''}`}>
      <div className="column-header">
        <h3>{title || defaultTitle}</h3>
        <span className="date-range">
          {formatMonth(startOfWeek, dateDisplayMode)} {startOfWeek.getDate()} – {formatMonth(endOfWeek, dateDisplayMode)} {endOfWeek.getDate()}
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
      {onPrev && onToday && onNext && (
        <ViewNavigation
          onPrev={onPrev}
          onToday={onToday}
          onNext={onNext}
          todayLabel="Today"
          prevDisabled={prevDisabled}
          nextDisabled={nextDisabled}
          todayDisabled={todayDisabled}
          className="week-column-navigation"
        />
      )}
    </div>
  )
}