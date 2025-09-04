import React, { useMemo } from 'react'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Task } from '../../types'
import { TaskInput } from '../common/TaskInput'
import { TaskItem } from '../task/TaskItem'
import { SortableTaskItem } from '../common/SortableTaskItem'

interface DayCellProps {
  date: Date
  isCurrentMonth: boolean
  isToday: boolean
  isSelected: boolean
  onClick: () => void
  containerId: string
  tasks: Task[]
}

/**
 * 日单元格组件 - 重构后的纯展示组件
 * 
 * 职责：
 * - 渲染单个日期单元格
 * - 显示日期和任务列表
 * - 支持拖拽功能
 * - 纯展示组件，所有数据通过props传入
 */
export const DayCell: React.FC<DayCellProps> = ({
  date,
  isCurrentMonth,
  isToday,
  isSelected,
  onClick,
  containerId,
  tasks
}) => {
  // 任务ID列表（为SortableContext缓存）
  const taskIds = useMemo(() => {
    return tasks.map(task => task.id)
  }, [tasks])
  
  // 设置可拖放区域
  const { setNodeRef } = useDroppable({
    id: containerId,
  })

  const cellClassName = [
    'day-cell',
    isCurrentMonth ? 'current-month' : 'other-month',
    isToday ? 'today' : '',
    isSelected ? 'selected' : '',
    tasks.length > 0 ? 'has-tasks' : ''
  ].filter(Boolean).join(' ')

  return (
    <div className={cellClassName} onClick={onClick}>
      <div className="day-header">
        <span className="day-number">{date.getDate()}</span>
      </div>
      
      <div className="day-tasks">
        {tasks.length > 0 ? (
          <SortableContext 
            id={containerId}
            items={taskIds}
            strategy={verticalListSortingStrategy}
          >
            <div ref={setNodeRef}>
              {tasks.map((task) => (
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