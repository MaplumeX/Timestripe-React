import React, { useMemo } from 'react'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Task } from '../../types'
import { TaskInput } from '../common/TaskInput'
import { TaskItem } from '../task/TaskItem'
import { SortableTaskItem } from '../common/SortableTaskItem'
import { ColumnSortMenu } from '../common/ColumnSortMenu'
import { SortType, SortDirection } from '../../utils/taskSorting'
import { useSortHandling } from '../../hooks/useSortHandling'

interface YearlyGoalsPanelProps {
  year: number
  onYearChange: (year: number) => void
  // 标准 Column 接口 - 必需参数
  containerId: string
  tasks: Task[]
  sortType: SortType
  sortDirection: SortDirection
  onSortChange: (sortType: SortType, direction: SortDirection) => void
}

export const YearlyGoalsPanel: React.FC<YearlyGoalsPanelProps> = ({
  year,
  onYearChange,
  containerId,
  tasks,
  sortType,
  sortDirection,
  onSortChange
}) => {
  // 使用统一的排序处理Hook - 与CalendarDataProvider和MonthlyGoalsPanel保持一致的逻辑
  const { handleSortChange } = useSortHandling({
    tasks,
    onSortChange
  })
  
  // 任务ID列表（为SortableContext缓存）
  const taskIds = useMemo(() => {
    return tasks.map(task => task.id)
  }, [tasks])
  
  // 缓存TaskInput的默认日期，避免每次重渲染创建新对象
  const defaultInputDate = useMemo(() => {
    return new Date(year, 0, 1)
  }, [year])
  
  // 设置可拖放区域
  const { setNodeRef } = useDroppable({
    id: containerId,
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
        <div className="header-actions">
          <ColumnSortMenu
            currentSort={sortType}
            currentDirection={sortDirection}
            onSortChange={handleSortChange}
            className="goals-panel-sort"
            compact={false}
          />
          <button 
            onClick={handleNextYear} 
            className="nav-btn"
            aria-label="下一年"
          >
            ›
          </button>
        </div>
      </div>
      
      <div className="goals-content">
        {tasks.length > 0 ? (
          <SortableContext 
            id={containerId}
            items={taskIds}
            strategy={verticalListSortingStrategy}
          >
            <div ref={setNodeRef}>
              {tasks.map((task) => (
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
        <TaskInput 
          placeholder="Add yearly goal..."
          horizon="years"
          defaultDate={defaultInputDate}
          onTaskCreated={() => {
            // Task will be automatically refreshed via data context
          }}
          className="hover-show-input"
        />
      </div>
    </div>
  )
}