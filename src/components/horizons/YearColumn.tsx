import React from 'react'
import { DndContext, closestCenter, DragEndEvent } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { useData } from '../../contexts/DataContext'
import { useSettings } from '../../contexts/SettingsContext'
import { TaskInput } from '../common/TaskInput'
import { TaskItem } from '../task/TaskItem'
import { SortableTaskItem } from '../common/SortableTaskItem'
import { ViewNavigation } from '../common/ViewNavigation'
import { formatYear } from '../../utils/dateUtils'
import { matchesTimeContext } from '../../utils/taskTimeUtils'
import { reorderTasks } from '../../utils/taskSorting'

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
  const { yearTasks, updateTask } = useData()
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
  
  // 按创建时间排序
  tasksForYear.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event
    
    if (!over || active.id === over.id) {
      return
    }
    
    const reorderedTasks = reorderTasks(tasksForYear, active.id as string, over.id as string)
    
    // 更新任务的创建时间以反映新的顺序
    const now = Date.now()
    for (let i = 0; i < reorderedTasks.length; i++) {
      const task = reorderedTasks[i]
      const newCreatedAt = new Date(now + i * 1000) // 每个任务间隔1秒
      await updateTask(task.id, { createdAt: newCreatedAt })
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
        <DndContext 
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext 
            items={tasksForYear.map(task => task.id)}
            strategy={verticalListSortingStrategy}
          >
            {tasksForYear.map((task) => (
              <SortableTaskItem key={task.id} id={task.id}>
                <TaskItem 
                  task={task} 
                  onTaskUpdated={() => {
                    // Force refresh of tasks for this year
                  }}
                  showDate={false}
                />
              </SortableTaskItem>
            ))}
          </SortableContext>
        </DndContext>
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
