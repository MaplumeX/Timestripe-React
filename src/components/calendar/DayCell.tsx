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
import { matchesTimeContext } from '../../utils/taskTimeUtils'
import { sortTasksByField, SortType, SortDirection } from '../../utils/taskSorting'

interface DayCellProps {
  date: Date
  isCurrentMonth: boolean
  isToday: boolean
  isSelected: boolean
  onClick: () => void
  containerId: string
  tasks: Task[]
  
  // 新增：排序相关props（仿照DayColumn）
  sortType?: SortType
  sortDirection?: SortDirection
  onSortChange?: (sortType: SortType, direction: SortDirection) => void
  
  // 新增：外部数据注入支持
  className?: string
  showSortMenu?: boolean  // 控制是否显示排序菜单
  placeholder?: string    // TaskInput占位符
}

/**
 * 日单元格组件 - 支持排序和数据注入的容器组件
 * 
 * 职责：
 * - 渲染单个日期单元格
 * - 显示日期和任务列表
 * - 支持拖拽功能
 * - 支持任务排序功能
 * - 支持外部数据注入，内部数据作为后备
 */
export const DayCell: React.FC<DayCellProps> = ({
  date,
  isCurrentMonth,
  isToday,
  isSelected,
  onClick,
  containerId,
  tasks: externalTasks,
  
  // 排序相关props
  sortType: externalSortType,
  sortDirection: externalSortDirection,
  onSortChange: externalOnSortChange,
  
  // 配置相关props
  className = '',
  showSortMenu = false,
  placeholder = "Add task..."
}) => {
  const { dayTasks: allDayTasks } = useData()
  
  // 使用排序状态管理Hook
  const { currentSortType, currentSortDirection, handleSortChange } = useSortState({
    externalSortType,
    externalSortDirection,
    externalOnSortChange,
    defaultSortType: 'createdAt',
    defaultSortDirection: 'asc'
  })
  
  // 使用外部传递的任务数据，否则使用内部数据并过滤（后备方案）
  const dayTasks = useMemo(() => {
    // 如果有外部传递的任务数据，直接使用（已经过滤和排序）
    if (externalTasks) {
      return externalTasks
    }
    
    // 否则使用内部数据并过滤（后备方案，用于独立使用DayCell时）
    return allDayTasks.filter(task => {
      // 只显示根任务（没有父任务的任务），子任务通过TaskItem递归渲染
      if (task.parentId) return false
      
      // 使用时间匹配逻辑
      return matchesTimeContext(task, date, 'day')
    })
  }, [allDayTasks, date, externalTasks])
  
  // 仅在没有外部排序控制时才应用排序（保持向后兼容）
  const sortedTasks = useMemo(() => {
    // 如果有外部传递的任务数据，说明父组件已经处理了排序，直接使用
    if (externalTasks) {
      return dayTasks
    }
    // 否则使用内部排序（单独使用DayCell时的后备方案）
    return sortTasksByField(dayTasks, currentSortType, currentSortDirection)
  }, [dayTasks, currentSortType, currentSortDirection, externalTasks])

  // 任务ID列表（为SortableContext缓存）
  const taskIds = useMemo(() => {
    return sortedTasks.map(task => task.id)
  }, [sortedTasks])
  
  // 设置可拖放区域
  const { setNodeRef } = useDroppable({
    id: containerId,
  })

  const cellClassName = [
    'day-cell',
    className,
    isCurrentMonth ? 'current-month' : 'other-month',
    isToday ? 'today' : '',
    isSelected ? 'selected' : '',
    sortedTasks.length > 0 ? 'has-tasks' : ''
  ].filter(Boolean).join(' ')

  return (
    <div className={cellClassName} onClick={onClick}>
      <div className="day-header">
        <span className="day-number">{date.getDate()}</span>
        {showSortMenu && (
          <ColumnSortMenu
            currentSort={currentSortType}
            currentDirection={currentSortDirection}
            onSortChange={handleSortChange}
            className="day-cell-sort"
            compact={true}
          />
        )}
      </div>
      
      <div className="day-tasks">
        {sortedTasks.length > 0 ? (
          <SortableContext 
            id={containerId}
            items={taskIds}
            strategy={verticalListSortingStrategy}
          >
            <div ref={setNodeRef}>
              {sortedTasks.map((task) => (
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
        
        {/* 添加任务输入框 - 保留位置空间，hover时显示内容 */}
        <div className="day-task-input-container">
          <TaskInput 
            placeholder={placeholder}
            horizon="days"
            defaultDate={date}
            onTaskCreated={() => {
              // Task will be automatically refreshed via data context
            }}
            className="hover-show-input task-input--compact"
          />
        </div>
      </div>
    </div>
  )
}
