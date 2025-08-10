import React from 'react'
import { useData } from '../../contexts/DataContext'
import { TaskInput } from '../common/TaskInput'
import { TaskItem } from '../common/TaskItem'
import { ViewNavigation } from '../common/ViewNavigation'

interface DayColumnProps {
  referenceDate?: Date
  onPrev?: () => void
  onToday?: () => void
  onNext?: () => void
  prevDisabled?: boolean
  nextDisabled?: boolean
  todayDisabled?: boolean
}

export const DayColumn: React.FC<DayColumnProps> = ({ 
  referenceDate, 
  onPrev, 
  onToday, 
  onNext, 
  prevDisabled = false, 
  nextDisabled = false,
  todayDisabled = false
}) => {
  const { dayTasks: allDayTasks } = useData()
  
  // Use referenceDate if provided, otherwise use today
  const displayDate = referenceDate || new Date()
  const normalizedDate = new Date(displayDate)
  normalizedDate.setHours(0, 0, 0, 0)
  
  const dayTasks = allDayTasks.filter(task => {
    if (!task.dueDate) return false
    const taskDate = new Date(task.dueDate)
    taskDate.setHours(0, 0, 0, 0)
    return taskDate.getTime() === normalizedDate.getTime()
  })

  return (
    <div className={`time-column ${onPrev && onToday && onNext ? 'day-column-with-navigation' : ''}`}>
      <div className="column-header">
        <h3>{displayDate.toLocaleDateString('en-US', { weekday: 'long' })}</h3>
        <span className="date">{displayDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}</span>
      </div>
      <div className="column-content">
        {dayTasks.map((task) => (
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
          defaultDate={displayDate}
          horizon="days"
          onTaskCreated={() => {
            // Force refresh of tasks for this day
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
          className="day-column-navigation"
        />
      )}
    </div>
  )
}