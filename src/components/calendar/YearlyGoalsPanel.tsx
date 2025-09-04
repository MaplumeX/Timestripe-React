import React, { useMemo } from 'react'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { useData } from '../../contexts/DataContext'
import { Task } from '../../types'
import { TaskInput } from '../common/TaskInput'
import { TaskItem } from '../task/TaskItem'
import { SortableTaskItem } from '../common/SortableTaskItem'

interface YearlyGoalsPanelProps {
  year: number
  onYearChange: (year: number) => void
  // 拖拽相关props - 参考DayColumn设计
  containerId?: string
  tasks?: Task[]
}

export const YearlyGoalsPanel: React.FC<YearlyGoalsPanelProps> = ({
  year,
  onYearChange,
  containerId,
  tasks: externalTasks
}) => {
  const { yearTasks: allYearTasks } = useData()
  
  // 使用外部传递的任务数据（已经过滤和排序），否则使用内部数据
  const yearGoals = useMemo(() => {
    if (externalTasks) {
      return externalTasks
    }
    
    // 后备方案：内部数据过滤
    return allYearTasks.filter(task => 
      !task.parentId && task.plannedYear === year
    )
  }, [allYearTasks, year, externalTasks])
  
  // 任务ID列表（为SortableContext缓存）
  const taskIds = useMemo(() => {
    return yearGoals.map(task => task.id)
  }, [yearGoals])
  
  // 设置可拖放区域
  const { setNodeRef } = useDroppable({
    id: containerId || 'yearly-goals-default',
  })

  const handlePrevYear = () => onYearChange(year - 1)
  const handleNextYear = () => onYearChange(year + 1)

  return (
    <div className="yearly-goals-panel">
      <div className="panel-header">
        <button 
          onClick={handlePrevYear} 
          className="nav-btn"
          aria-label="上一年"
        >
          ‹
        </button>
        <h3 className="year-title">{year}</h3>
        <button 
          onClick={handleNextYear} 
          className="nav-btn"
          aria-label="下一年"
        >
          ›
        </button>
      </div>
      
      <div className="goals-list">
        {yearGoals.length > 0 ? (
          <SortableContext 
            id={containerId || 'yearly-goals-default'}
            items={taskIds}
            strategy={verticalListSortingStrategy}
          >
            <div ref={setNodeRef}>
              {yearGoals.map((task) => (
                <SortableTaskItem key={task.id} id={task.id}>
                  <TaskItem 
                    task={task}
                    showDate={false}
                  />
                </SortableTaskItem>
              ))}
            </div>
          </SortableContext>
        ) : (
          <div className="empty-state">
            <p>暂无年度目标</p>
            <p className="empty-hint">设定你今年想要实现的重大目标</p>
          </div>
        )}
      </div>
      
      <TaskInput 
        placeholder="Add yearly goal..."
        horizon="years"
        defaultDate={new Date(year, 0, 1)}
        onTaskCreated={() => {
          // Task will be automatically refreshed via data context
        }}
      />
    </div>
  )
}