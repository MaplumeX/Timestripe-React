import React from 'react'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { useData } from '../../contexts/DataContext'
import { useSettings } from '../../contexts/SettingsContext'
import { TaskInput } from '../common/TaskInput'
import { TaskItem } from '../task/TaskItem'
import { SortableTaskItem } from '../common/SortableTaskItem'
import { ViewNavigation } from '../common/ViewNavigation'
import { formatMonth } from '../../utils/dateUtils'
import { matchesTimeContext, getWeekStart, getWeekNumber } from '../../utils/taskTimeUtils'

interface WeekColumnProps {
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

export const WeekColumn: React.FC<WeekColumnProps> = ({ 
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
  const { weekTasks } = useData()
  const { dateDisplayMode } = useSettings()
  
  // Use referenceDate if provided, otherwise use today
  const baseDate = referenceDate || new Date()
  const startOfWeek = getWeekStart(baseDate)
  const endOfWeek = new Date(startOfWeek)
  endOfWeek.setDate(startOfWeek.getDate() + 6)
  endOfWeek.setHours(23, 59, 59, 999)
  
  const tasksForWeek = weekTasks.filter(task => {
    // 只显示根任务（没有父任务的任务），子任务通过TaskItem递归渲染
    if (task.parentId) return false
    
    // 使用新的时间匹配逻辑
    return matchesTimeContext(task, baseDate, 'week')
  })
  
  // 按创建时间排序
  tasksForWeek.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())

  // 设置可拖放区域
  const { setNodeRef } = useDroppable({
    id: containerId || 'week-default',
  })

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
        <SortableContext 
          id={containerId || 'week-default'}
          items={tasksForWeek.map(task => task.id)}
          strategy={verticalListSortingStrategy}
        >
          <div ref={setNodeRef}>
            {tasksForWeek.map((task) => (
              <SortableTaskItem key={task.id} id={task.id}>
                <TaskItem 
                  task={task} 
                  onTaskUpdated={() => {
                    // Force refresh of tasks for this week
                  }}
                  showDate={false}
                />
              </SortableTaskItem>
            ))}
          </div>
        </SortableContext>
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