import React, { useMemo } from 'react'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { useData } from '../../contexts/DataContext'
import { Task } from '../../types'
import { TaskInput } from '../common/TaskInput'
import { TaskItem } from '../task/TaskItem'
import { SortableTaskItem } from '../common/SortableTaskItem'
import { matchesTimeContext } from '../../utils/taskTimeUtils'

interface DayCellProps {
  date: Date
  isCurrentMonth: boolean
  isToday: boolean
  isSelected: boolean
  onClick: () => void
  // 拖拽相关props - 参考DayColumn设计
  containerId?: string
  tasks?: Task[]
}

export const DayCell: React.FC<DayCellProps> = ({
  date,
  isCurrentMonth,
  isToday,
  isSelected,
  onClick,
  containerId,
  tasks: externalTasks
}) => {
  const { dayTasks: allDayTasks } = useData()
  
  // 使用外部传递的任务数据（已经过滤和排序），否则使用内部数据
  const dayTaskList = useMemo(() => {
    if (externalTasks) {
      return externalTasks
    }
    
    // 后备方案：内部数据过滤
    return allDayTasks.filter(task => 
      !task.parentId &&
      matchesTimeContext(task, date, 'day')
    )
  }, [allDayTasks, date, externalTasks])
  
  // 任务ID列表（为SortableContext缓存）
  const taskIds = useMemo(() => {
    return dayTaskList.map(task => task.id)
  }, [dayTaskList])
  
  // 设置可拖放区域
  const { setNodeRef } = useDroppable({
    id: containerId || `day-${date.getTime()}`,
  })

  const cellClassName = [
    'day-cell',
    isCurrentMonth ? 'current-month' : 'other-month',
    isToday ? 'today' : '',
    isSelected ? 'selected' : '',
    dayTaskList.length > 0 ? 'has-tasks' : ''
  ].filter(Boolean).join(' ')

  return (
    <div className={cellClassName} onClick={onClick}>
      <div className="day-header">
        <span className="day-number">{date.getDate()}</span>
      </div>
      
      <div className="day-tasks">
        {dayTaskList.length > 0 ? (
          <SortableContext 
            id={containerId || `day-${date.getTime()}`}
            items={taskIds}
            strategy={verticalListSortingStrategy}
          >
            <div ref={setNodeRef}>
              {dayTaskList.map((task) => (
                <SortableTaskItem key={task.id} id={task.id}>
                  <div className="compact-task-item">
                    <TaskItem 
                      task={task}
                      showDate={false}
                    />
                  </div>
                </SortableTaskItem>
              ))}
            </div>
          </SortableContext>
        ) : null}
        
        {/* 添加任务输入框 - 仅在选中日期时显示 */}
        {isSelected && (
          <TaskInput 
            placeholder="Add task..."
            horizon="days"
            defaultDate={date}
            onTaskCreated={() => {
              // Task will be automatically refreshed via data context
            }}
          />
        )}
      </div>
    </div>
  )
}