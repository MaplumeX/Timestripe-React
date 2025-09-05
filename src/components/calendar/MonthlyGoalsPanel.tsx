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

interface MonthlyGoalsPanelProps {
  year: number
  month: number
  onMonthChange: (month: number) => void
  // 拖拽相关props - 参考DayColumn设计
  containerId?: string
  tasks?: Task[]
  
  // 排序功能props
  sortType?: SortType
  sortDirection?: SortDirection
  onSortChange?: (sortType: SortType, direction: SortDirection) => void
  showSortMenu?: boolean
}

export const MonthlyGoalsPanel: React.FC<MonthlyGoalsPanelProps> = ({
  year,
  month,
  onMonthChange,
  containerId,
  tasks: externalTasks,
  
  // 排序功能
  sortType: externalSortType,
  sortDirection: externalSortDirection,
  onSortChange: externalOnSortChange,
  showSortMenu = false
}) => {
  const { monthTasks: allMonthTasks } = useData()
  
  // 使用排序状态管理Hook
  const { currentSortType, currentSortDirection, handleSortChange } = useSortState({
    externalSortType,
    externalSortDirection,
    externalOnSortChange,
    defaultSortType: 'createdAt',
    defaultSortDirection: 'asc'
  })
  
  // 使用外部传递的任务数据（已经过滤和排序），否则使用内部数据并排序
  const monthGoals = useMemo(() => {
    if (externalTasks) {
      return externalTasks
    }
    
    // 后备方案：内部数据过滤和排序
    const filtered = allMonthTasks.filter(task => 
      !task.parentId &&
      task.plannedYear === year &&
      task.plannedMonth === month + 1
    )
    return sortTasksByField(filtered, currentSortType, currentSortDirection)
  }, [allMonthTasks, year, month, externalTasks, currentSortType, currentSortDirection])
  
  // 任务ID列表（为SortableContext缓存）
  const taskIds = useMemo(() => {
    return monthGoals.map(task => task.id)
  }, [monthGoals])
  
  // 设置可拖放区域
  const { setNodeRef } = useDroppable({
    id: containerId || 'monthly-goals-default',
  })

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ]

  const monthNamesZh = [
    '一月', '二月', '三月', '四月', '五月', '六月',
    '七月', '八月', '九月', '十月', '十一月', '十二月'
  ]

  const handlePrevMonth = () => {
    onMonthChange(month - 1)
  }
  
  const handleNextMonth = () => {
    onMonthChange(month + 1)
  }

  return (
    <div className="monthly-goals-panel">
      <div className="panel-header">
        <button 
          onClick={handlePrevMonth} 
          className="nav-btn"
          aria-label="上个月"
        >
          ‹
        </button>
        <h3 className="month-title">
          {monthNames[month]}
          <span className="month-title-zh">{monthNamesZh[month]}</span>
        </h3>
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
            onClick={handleNextMonth} 
            className="nav-btn"
            aria-label="下个月"
          >
            ›
          </button>
        </div>
      </div>
      
      <div className="goals-list">
        {monthGoals.length > 0 ? (
          <SortableContext 
            id={containerId || 'monthly-goals-default'}
            items={taskIds}
            strategy={verticalListSortingStrategy}
          >
            <div ref={setNodeRef}>
              {monthGoals.map((task) => (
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
            <p>暂无月度目标</p>
            <p className="empty-hint">设定本月的关键目标和里程碑</p>
          </div>
        )}
      </div>
      
      <div className="monthly-task-input-container">
        <TaskInput 
          placeholder="Add monthly goal..."
          horizon="months"
          defaultDate={new Date(year, month, 1)}
          onTaskCreated={() => {
            // Task will be automatically refreshed via data context
          }}
          className="hover-show-input"
        />
      </div>
    </div>
  )
}