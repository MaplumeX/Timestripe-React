import React, { useMemo } from 'react'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { useData } from '../../contexts/DataContext'
import { Task } from '../../types'
import { TaskInput } from '../common/TaskInput'
import { TaskItem } from '../task/TaskItem'
import { SortableTaskItem } from '../common/SortableTaskItem'
import { ColumnSortMenu } from '../common/ColumnSortMenu'
import { SortType, SortDirection } from '../../utils/taskSorting'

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
  const { updateTask, refreshData } = useData()
  
  // 简化的排序处理 - 直接使用传入的排序回调
  // 与MonthlyGoalsPanel保持完全一致的处理逻辑
  const handleSortChange = (sortType: SortType, direction: SortDirection) => {
    // 对于自定义排序，需要先设置 customOrder 字段
    if (sortType === 'custom') {
      const updatePromises = tasks.map((task, index) => 
        updateTask(task.id, {
          customOrder: (index + 1) * 100,  // 100, 200, 300...
          updatedAt: new Date()
        })
      )
      
      Promise.all(updatePromises).then(() => {
        refreshData()
        onSortChange(sortType, direction)
      }).catch((error) => {
        console.error('设置自定义排序失败:', error)
        // TODO: 考虑添加用户友好的错误提示，如Toast通知
        // 保持当前排序状态，不更新为custom
      })
    } else {
      onSortChange(sortType, direction)
    }
  }
  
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