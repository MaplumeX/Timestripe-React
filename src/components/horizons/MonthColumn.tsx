import React from 'react'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { useData } from '../../contexts/DataContext'
import { useSettings } from '../../contexts/SettingsContext'
import { TaskInput } from '../common/TaskInput'
import { TaskItem } from '../task/TaskItem'
import { SortableTaskItem } from '../common/SortableTaskItem'
import { ViewNavigation } from '../common/ViewNavigation'
import { formatMonth, formatYear } from '../../utils/dateUtils'
import { matchesTimeContext } from '../../utils/taskTimeUtils'

interface MonthColumnProps {
  referenceDate?: Date
  title?: string
  className?: string
  containerId?: string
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
  containerId,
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
  
  const tasksForMonth = monthTasks.filter(task => {
    // 只显示根任务（没有父任务的任务），子任务通过TaskItem递归渲染
    if (task.parentId) return false
    
    // 使用新的时间匹配逻辑
    return matchesTimeContext(task, baseDate, 'month')
  })
  
  // 按创建时间排序
  tasksForMonth.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())

  // 设置可拖放区域
  const { setNodeRef } = useDroppable({
    id: containerId || 'month-default',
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
        <SortableContext 
          id={containerId || 'month-default'}
          items={tasksForMonth.map(task => task.id)}
          strategy={verticalListSortingStrategy}
        >
          <div ref={setNodeRef}>
            {tasksForMonth.map((task) => (
              <SortableTaskItem key={task.id} id={task.id}>
                <TaskItem 
                  task={task} 
                  onTaskUpdated={() => {
                    // Force refresh of tasks for this month
                  }}
                  showDate={false}
                />
              </SortableTaskItem>
            ))}
          </div>
        </SortableContext>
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