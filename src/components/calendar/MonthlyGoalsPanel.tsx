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

interface MonthlyGoalsPanelProps {
  year: number
  month: number
  onMonthChange: (year: number, month: number) => void
  // 标准 Column 接口 - 必需参数
  containerId: string
  tasks: Task[]
  sortType: SortType
  sortDirection: SortDirection
  onSortChange: (sortType: SortType, direction: SortDirection) => void
}

export const MonthlyGoalsPanel: React.FC<MonthlyGoalsPanelProps> = ({
  year,
  month,
  onMonthChange,
  containerId,
  tasks,
  sortType,
  sortDirection,
  onSortChange
}) => {
  // 使用统一的排序处理Hook - 与CalendarDataProvider保持一致的逻辑
  const { handleSortChange } = useSortHandling({
    tasks,
    onSortChange
  })
  
  // 任务ID列表（为SortableContext缓存）
  const taskIds = useMemo(() => {
    return tasks.map(task => task.id)
  }, [tasks])
  
  // 设置可拖放区域
  const { setNodeRef } = useDroppable({
    id: containerId,
  })

  // 月度导航函数
  const handlePrevMonth = () => {
    const prevMonth = month === 0 ? 11 : month - 1
    const prevYear = month === 0 ? year - 1 : year
    onMonthChange(prevYear, prevMonth)
  }
  
  const handleNextMonth = () => {
    const nextMonth = month === 11 ? 0 : month + 1
    const nextYear = month === 11 ? year + 1 : year
    onMonthChange(nextYear, nextMonth)
  }

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ]

  const monthNamesZh = [
    '一月', '二月', '三月', '四月', '五月', '六月',
    '七月', '八月', '九月', '十月', '十一月', '十二月'
  ]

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
          <ColumnSortMenu
            currentSort={sortType}
            currentDirection={sortDirection}
            onSortChange={handleSortChange}
            className="goals-panel-sort"
            compact={false}
          />
          <button 
            onClick={handleNextMonth} 
            className="nav-btn"
            aria-label="下个月"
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
            <p>暂无月度目标</p>
            <p className="empty-hint">设定本月的关键目标和里程碑</p>
          </div>
        )}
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