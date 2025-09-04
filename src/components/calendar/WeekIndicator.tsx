import React, { useMemo } from 'react'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { useData } from '../../contexts/DataContext'
import { Task } from '../../types'
import { TaskItem } from '../task/TaskItem'
import { SortableTaskItem } from '../common/SortableTaskItem'
import { TaskInput } from '../common/TaskInput'
import { getWeekNumber } from '../../utils/taskTimeUtils'

interface WeekIndicatorProps {
  weekNumber: number
  year: number
  weekStartDate: Date
  // 拖拽相关props - 支持周任务拖拽
  containerId?: string
  tasks?: Task[]
}

export const WeekIndicator: React.FC<WeekIndicatorProps> = ({
  weekNumber,
  year,
  weekStartDate,
  containerId,
  tasks: externalTasks
}) => {
  const { weekTasks: allWeekTasks } = useData()
  
  // 使用外部传递的任务数据（已经过滤和排序），否则使用内部数据
  const weekTaskList = useMemo(() => {
    if (externalTasks) {
      return externalTasks
    }
    
    // 后备方案：内部数据过滤
    const weekEndDate = new Date(weekStartDate)
    weekEndDate.setDate(weekStartDate.getDate() + 6)
    
    return allWeekTasks.filter(task => {
      if (task.parentId) return false
      
      // 检查任务是否在这周内
      if (task.plannedYear === year) {
        if (task.plannedWeek !== undefined) {
          // 如果任务有明确的周数设置
          return task.plannedWeek === weekNumber
        }
      }
      
      return false
    })
  }, [allWeekTasks, year, weekNumber, weekStartDate, externalTasks])
  
  // 任务ID列表（为SortableContext缓存）
  const taskIds = useMemo(() => {
    return weekTaskList.map(task => task.id)
  }, [weekTaskList])
  
  // 设置可拖放区域
  const { setNodeRef } = useDroppable({
    id: containerId || `week-${year}-${weekNumber}`,
  })

  // 计算任务统计信息
  const weekTaskInfo = useMemo(() => {
    return {
      total: weekTaskList.length,
      completed: weekTaskList.filter(task => task.completed).length
    }
  }, [weekTaskList])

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
      
      {/* 完整显示周目标任务 */}
      <div className="week-tasks">
        {weekTaskList.length > 0 ? (
          <SortableContext 
            id={containerId || `week-${year}-${weekNumber}`}
            items={taskIds}
            strategy={verticalListSortingStrategy}
          >
            <div ref={setNodeRef}>
              {weekTaskList.map((task) => (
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