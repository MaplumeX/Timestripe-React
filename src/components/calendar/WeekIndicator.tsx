import React, { useMemo } from 'react'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Task } from '../../types'
import { TaskItem } from '../task/TaskItem'
import { SortableTaskItem } from '../common/SortableTaskItem'
import { TaskInput } from '../common/TaskInput'

interface WeekIndicatorProps {
  weekNumber: number
  weekStartDate: Date
  containerId: string
  tasks: Task[]
}

/**
 * 周指示器组件 - 重构后的纯展示组件
 * 
 * 职责：
 * - 渲染周数标识和任务统计
 * - 显示周任务列表
 * - 支持拖拽功能
 * - 纯展示组件，所有数据通过props传入
 */
export const WeekIndicator: React.FC<WeekIndicatorProps> = ({
  weekNumber,
  weekStartDate,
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

  // 计算任务统计信息
  const weekTaskInfo = useMemo(() => {
    return {
      total: tasks.length,
      completed: tasks.filter(task => task.completed).length
    }
  }, [tasks])

  return (
    <div className="week-indicator">
      <div className="week-info">
        <div className="week-label">W{weekNumber}</div>
        
        {weekTaskInfo.total > 0 && (
          <div className="week-task-summary">
            <div className="task-count">
              {weekTaskInfo.completed}/{weekTaskInfo.total}
            </div>
            <div className="progress-bar">
              <div 
                className="progress-fill"
                style={{
                  width: weekTaskInfo.total > 0 
                    ? `${(weekTaskInfo.completed / weekTaskInfo.total) * 100}%`
                    : '0%'
                }}
              />
            </div>
          </div>
        )}
      </div>
      
      {/* 显示周任务 */}
      <div className="week-tasks">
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
        
        {/* 添加周任务输入框 */}
        <TaskInput 
          placeholder="Add weekly goal..."
          horizon="weeks"
          defaultDate={weekStartDate}
          onTaskCreated={() => {
            // Task will be automatically refreshed via data context
          }}
        />
      </div>
    </div>
  )
}