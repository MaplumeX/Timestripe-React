import React from 'react'
import { useData } from '../../contexts/DataContext'
import { useSettings } from '../../contexts/SettingsContext'
import { TaskInput } from '../common/TaskInput'
import { TaskItem } from '../common/TaskItem'
import { formatMonth, formatYear } from '../../utils/dateUtils'
import { ViewNavigation } from '../common/ViewNavigation'

interface MonthColumnProps {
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

export const MonthColumn: React.FC<MonthColumnProps> = ({ 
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
  const { monthTasks } = useData()
  const { dateDisplayMode } = useSettings()
  
  // Use referenceDate if provided, otherwise use today
  const baseDate = referenceDate || new Date()
  const startOfMonth = new Date(baseDate.getFullYear(), baseDate.getMonth(), 1)
  const endOfMonth = new Date(baseDate.getFullYear(), baseDate.getMonth() + 1, 0)
  
  const tasksForMonth = monthTasks.filter(task => {
    // 只显示根任务（没有父任务的任务），子任务通过TaskItem递归渲染
    if (task.parentId) return false
    
    if (!task.createdAt) return false
    const taskDate = new Date(task.createdAt)
    return taskDate >= startOfMonth && taskDate <= endOfMonth
  })

  const monthName = formatMonth(baseDate, dateDisplayMode)
  const year = formatYear(baseDate, dateDisplayMode)
  const defaultTitle = monthName

  return (
    <div className={`time-column ${className} ${onPrev && onToday && onNext ? 'month-column-with-navigation' : ''}`}>
      <div className="column-header">
        <h3>{title || defaultTitle}</h3>
        <span className="date-range">
          {year}
        </span>
      </div>
      <div className="column-content">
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
          placeholder="Add..."
          defaultDate={startOfMonth}
          horizon="months"
          onTaskCreated={() => {
            // Force refresh of tasks for this month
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
          className="month-column-navigation"
        />
      )}
    </div>
  )
}