import React from 'react'
import { useData } from '../../contexts/DataContext'
import { useSettings } from '../../contexts/SettingsContext'
import { TaskInput } from '../common/TaskInput'
import { TaskItem } from '../task/TaskItem'
import { ViewNavigation } from '../common/ViewNavigation'
import { formatYear } from '../../utils/dateUtils'
import { matchesTimeContext } from '../../utils/taskTimeUtils'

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
  const { yearTasks } = useData()
  const { dateDisplayMode } = useSettings()
  
  // Use referenceDate if provided, otherwise use current year
  const baseDate = referenceDate || new Date()
  const year = baseDate.getFullYear()
  const yearStart = new Date(year, 0, 1)
  
  const tasksForYear = yearTasks.filter(task => {
    // 只显示根任务（没有父任务的任务），子任务通过TaskItem递归渲染
    if (task.parentId) return false
    
    // 使用新的时间匹配逻辑
    return matchesTimeContext(task, baseDate, 'year')
  })
  
  // 按sortOrder排序（新的时间段排序逻辑）
  tasksForYear.sort((a, b) => a.sortOrder - b.sortOrder)


  const defaultTitle = formatYear(baseDate, dateDisplayMode)

  return (
    <div className={`time-column ${className} ${onPrev && onToday && onNext ? 'year-column-with-navigation' : ''}`}>
      <div className="column-header">
        <h3>{title || defaultTitle}</h3>
        <span className="date-range">&nbsp;</span>
      </div>
      <div className="column-content">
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
