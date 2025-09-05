import React, { useMemo } from 'react'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { useData } from '../../contexts/DataContext'
import { Task } from '../../types'
import { TaskInput } from '../common/TaskInput'
import { TaskItem } from '../task/TaskItem'
import { SortableTaskItem } from '../common/SortableTaskItem'
import { ColumnSortMenu } from '../common/ColumnSortMenu'
import { useSortState } from '../../hooks/useSortState'
import { sortTasksByField, SortType, SortDirection } from '../../utils/taskSorting'

interface YearlyGoalsPanelProps {
  year: number
  onYearChange: (year: number) => void
  // 拖拽相关props - 参考DayColumn设计
  containerId?: string
  tasks?: Task[]
  
  // 排序功能props
  sortType?: SortType
  sortDirection?: SortDirection
  onSortChange?: (sortType: SortType, direction: SortDirection) => void
  showSortMenu?: boolean
}

export const YearlyGoalsPanel: React.FC<YearlyGoalsPanelProps> = ({
  year,
  onYearChange,
  containerId,
  tasks: externalTasks,
  
  // 排序功能
  sortType: externalSortType,
  sortDirection: externalSortDirection,
  onSortChange: externalOnSortChange,
  showSortMenu = false
}) => {
  const { yearTasks: allYearTasks } = useData()
  
  // 使用排序状态管理Hook
  const { currentSortType, currentSortDirection, handleSortChange } = useSortState({
    externalSortType,
    externalSortDirection,
    externalOnSortChange,
    defaultSortType: 'createdAt',
    defaultSortDirection: 'asc'
  })
  
  // 使用外部传递的任务数据（已经过滤和排序），否则使用内部数据并排序
  const yearGoals = useMemo(() => {
    if (externalTasks) {
      return externalTasks
    }
    
    // 后备方案：内部数据过滤和排序
    const filtered = allYearTasks.filter(task => 
      !task.parentId && task.plannedYear === year
    )
    return sortTasksByField(filtered, currentSortType, currentSortDirection)
  }, [allYearTasks, year, externalTasks, currentSortType, currentSortDirection])
  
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
        <div className="header-actions">
          {showSortMenu && (
            <ColumnSortMenu
              currentSort={currentSortType}
              currentDirection={currentSortDirection}
              onSortChange={handleSortChange}
              className="goals-panel-sort"
              compact={false}
            />
          )}
          <button 
            onClick={handleNextYear} 
            className="nav-btn"
            aria-label="下一年"
          >
            ›
          </button>
        </div>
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
      
      <div className="yearly-task-input-container">
        <TaskInput 
          placeholder="Add yearly goal..."
          horizon="years"
          defaultDate={new Date(year, 0, 1)}
          onTaskCreated={() => {
            // Task will be automatically refreshed via data context
          }}
          className="hover-show-input"
        />
      </div>
    </div>
  )
}