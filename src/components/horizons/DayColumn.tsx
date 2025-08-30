import React from 'react'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { useData } from '../../contexts/DataContext'
import { useSettings } from '../../contexts/SettingsContext'
import { TaskInput } from '../common/TaskInput'
import { TaskItem } from '../task/TaskItem'
import { SortableTaskItem } from '../common/SortableTaskItem'
import { ViewNavigation } from '../common/ViewNavigation'
import { formatDay, formatMonth } from '../../utils/dateUtils'
import { matchesTimeContext } from '../../utils/taskTimeUtils'

interface DayColumnProps {
  referenceDate?: Date
  containerId?: string
  onPrev?: () => void
  onToday?: () => void
  onNext?: () => void
  prevDisabled?: boolean
  nextDisabled?: boolean
  todayDisabled?: boolean
}

export const DayColumn: React.FC<DayColumnProps> = ({ 
  referenceDate, 
  containerId,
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
  
  // 按创建时间排序
  dayTasks.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())

  // 设置可拖放区域
  const { setNodeRef } = useDroppable({
    id: containerId || 'day-default',
  })

  return (
    <div className={`time-column ${onPrev && onToday && onNext ? 'day-column-with-navigation' : ''}`}>
      <div className="column-header">
        <h3>{formatDay(displayDate, dateDisplayMode)}</h3>
        <span className="date">{formatMonth(displayDate, dateDisplayMode)} {displayDate.getDate()}</span>
      </div>
      <div className="column-content">
        <SortableContext 
          id={containerId || 'day-default'}
          items={dayTasks.map(task => task.id)}
          strategy={verticalListSortingStrategy}
        >
          <div ref={setNodeRef}>
            {dayTasks.map((task) => (
              <SortableTaskItem key={task.id} id={task.id}>
                <TaskItem 
                  task={task} 
                  onTaskUpdated={() => {
                    // Force refresh of tasks for today
                  }}
                  showDate={false}
                />
              </SortableTaskItem>
            ))}
          </div>
        </SortableContext>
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