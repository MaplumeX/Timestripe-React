import React from 'react'
import { DndContext, closestCenter, DragEndEvent } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { useData } from '../../contexts/DataContext'
import { useSettings } from '../../contexts/SettingsContext'
import { TaskInput } from '../common/TaskInput'
import { TaskItem } from '../task/TaskItem'
import { SortableTaskItem } from '../common/SortableTaskItem'
import { ViewNavigation } from '../common/ViewNavigation'
import { formatDay, formatMonth } from '../../utils/dateUtils'
import { matchesTimeContext } from '../../utils/taskTimeUtils'
import { reorderTasks } from '../../utils/taskSorting'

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
  const { dayTasks: allDayTasks, updateTask } = useData()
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

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event
    
    if (!over || active.id === over.id) {
      return
    }
    
    const reorderedTasks = reorderTasks(dayTasks, active.id as string, over.id as string)
    
    // 更新任务的创建时间以反映新的顺序
    const now = Date.now()
    for (let i = 0; i < reorderedTasks.length; i++) {
      const task = reorderedTasks[i]
      const newCreatedAt = new Date(now + i * 1000) // 每个任务间隔1秒
      await updateTask(task.id, { createdAt: newCreatedAt })
    }
  }

  return (
    <div className={`time-column ${onPrev && onToday && onNext ? 'day-column-with-navigation' : ''}`}>
      <div className="column-header">
        <h3>{formatDay(displayDate, dateDisplayMode)}</h3>
        <span className="date">{formatMonth(displayDate, dateDisplayMode)} {displayDate.getDate()}</span>
      </div>
      <div className="column-content">
        <DndContext 
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext 
            items={dayTasks.map(task => task.id)}
            strategy={verticalListSortingStrategy}
          >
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
          </SortableContext>
        </DndContext>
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