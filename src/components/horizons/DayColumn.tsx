import React from 'react'
import { useData } from '../../contexts/DataContext'
import { useSettings } from '../../contexts/SettingsContext'
import { TaskInput } from '../common/TaskInput'
import { TaskItem } from '../task/TaskItem'
import { ViewNavigation } from '../common/ViewNavigation'
import { formatDay, formatMonth } from '../../utils/dateUtils'
import { matchesTimeContext } from '../../utils/taskTimeUtils'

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
  const { dateDisplayMode } = useSettings()
  
  // Use referenceDate if provided, otherwise use today
  const displayDate = referenceDate || new Date()
  const normalizedDate = new Date(displayDate)
  normalizedDate.setHours(0, 0, 0, 0)
  
  const dayTasks = allDayTasks.filter(task => {
    // 只显示根任务（没有父任务的任务），子任务通过TaskItem递归渲染
    if (task.parentId) return false
    
    // 使用新的时间匹配逻辑
    return matchesTimeContext(task, normalizedDate, 'day')
  })
  
  // 按sortOrder排序（新的时间段排序逻辑）
  dayTasks.sort((a, b) => a.sortOrder - b.sortOrder)

  return (
    <div className={`time-column ${onPrev && onToday && onNext ? 'day-column-with-navigation' : ''}`}>
      <div className="column-header">
        <h3>{formatDay(displayDate, dateDisplayMode)}</h3>
        <span className="date">{formatMonth(displayDate, dateDisplayMode)} {displayDate.getDate()}</span>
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