import React, { useMemo, useCallback } from 'react'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Task } from '../../types'
import { TaskInput } from '../common/TaskInput'
import { TaskItem } from '../task/TaskItem'
import { SortableTaskItem } from '../common/SortableTaskItem'
import { ColumnSortMenu } from '../common/ColumnSortMenu'
import { SortType, SortDirection } from '../../utils/taskSorting'
import { useSortHandling } from '../../hooks/useSortHandling'

interface UnifiedGoalsPanelProps {
  // 面板类型配置
  timeType: 'year' | 'month'
  
  // 时间导航
  referenceDate: Date
  onDateChange: (date: Date) => void
  
  // 标准 Column 接口 - 与Horizons对齐
  containerId: string
  tasks: Task[]
  sortType: SortType
  sortDirection: SortDirection
  onSortChange: (sortType: SortType, direction: SortDirection) => void
  
  // 可选配置
  className?: string
}

/**
 * 统一目标面板组件 - Calendar模块重构
 * 
 * 设计目标：
 * - 合并YearlyGoalsPanel和MonthlyGoalsPanel为单一可配置组件
 * - 采用Horizons模块的Column接口标准
 * - 减少代码重复，提高维护效率
 * - 保持原有的UI和交互体验
 * 
 * 架构变更：
 * - 通过timeType参数区分年度/月度模式
 * - 统一的时间导航逻辑
 * - 标准化的排序和拖拽接口
 * - 与Horizons Column组件接口对齐
 */
export const UnifiedGoalsPanel: React.FC<UnifiedGoalsPanelProps> = ({
  timeType,
  referenceDate,
  onDateChange,
  containerId,
  tasks,
  sortType,
  sortDirection,
  onSortChange,
  className = ''
}) => {
  // 使用统一的排序处理Hook - 与原有逻辑保持一致
  const { handleSortChange } = useSortHandling({
    tasks,
    onSortChange
  })
  
  // 任务ID列表（为SortableContext缓存）
  const taskIds = useMemo(() => {
    return tasks.map(task => task.id)
  }, [tasks])
  
  // 根据timeType生成配置
  const panelConfig = useMemo(() => {
    if (timeType === 'year') {
      const year = referenceDate.getFullYear()
      return {
        title: year.toString(),
        horizon: 'years' as const,
        defaultDate: new Date(year, 0, 1),
        placeholder: 'Add yearly goal...',
        emptyStateTitle: '暂无年度目标',
        emptyStateHint: '设定你今年想要实现的重大目标',
        navLabel: { prev: '上一年', next: '下一年' },
        className: 'yearly-goals-panel'
      }
    } else {
      const year = referenceDate.getFullYear()
      const month = referenceDate.getMonth()
      const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
                         'July', 'August', 'September', 'October', 'November', 'December']
      const monthNamesZh = ['一月', '二月', '三月', '四月', '五月', '六月',
                           '七月', '八月', '九月', '十月', '十一月', '十二月']
      
      return {
        title: monthNames[month],
        subtitle: monthNamesZh[month],
        horizon: 'months' as const,
        defaultDate: new Date(year, month, 1),
        placeholder: 'Add monthly goal...',
        emptyStateTitle: '暂无月度目标', 
        emptyStateHint: '设定本月的关键目标和里程碑',
        navLabel: { prev: '上个月', next: '下个月' },
        className: 'monthly-goals-panel'
      }
    }
  }, [timeType, referenceDate])
  
  // 时间导航处理
  const handlePrevious = useCallback(() => {
    if (timeType === 'year') {
      const newDate = new Date(referenceDate)
      newDate.setFullYear(referenceDate.getFullYear() - 1)
      onDateChange(newDate)
    } else {
      const newDate = new Date(referenceDate)
      const prevMonth = referenceDate.getMonth() === 0 ? 11 : referenceDate.getMonth() - 1
      const prevYear = referenceDate.getMonth() === 0 ? referenceDate.getFullYear() - 1 : referenceDate.getFullYear()
      newDate.setFullYear(prevYear)
      newDate.setMonth(prevMonth)
      onDateChange(newDate)
    }
  }, [timeType, referenceDate, onDateChange])
  
  const handleNext = useCallback(() => {
    if (timeType === 'year') {
      const newDate = new Date(referenceDate)
      newDate.setFullYear(referenceDate.getFullYear() + 1)
      onDateChange(newDate)
    } else {
      const newDate = new Date(referenceDate)
      const nextMonth = referenceDate.getMonth() === 11 ? 0 : referenceDate.getMonth() + 1
      const nextYear = referenceDate.getMonth() === 11 ? referenceDate.getFullYear() + 1 : referenceDate.getFullYear()
      newDate.setFullYear(nextYear)
      newDate.setMonth(nextMonth)
      onDateChange(newDate)
    }
  }, [timeType, referenceDate, onDateChange])
  
  // 设置可拖放区域
  const { setNodeRef } = useDroppable({
    id: containerId,
  })

  return (
    <div className={`unified-goals-panel ${panelConfig.className} ${className}`}>
      <div className="panel-header">
        <button 
          onClick={handlePrevious} 
          className="nav-btn"
          aria-label={panelConfig.navLabel.prev}
        >
          ‹
        </button>
        <div className="title-section">
          <h3 className="panel-title">{panelConfig.title}</h3>
          {panelConfig.subtitle && (
            <span className="panel-subtitle">{panelConfig.subtitle}</span>
          )}
        </div>
        <div className="header-actions">
          <ColumnSortMenu
            currentSort={sortType}
            currentDirection={sortDirection}
            onSortChange={handleSortChange}
            className="goals-panel-sort"
            compact={false}
          />
          <button 
            onClick={handleNext} 
            className="nav-btn"
            aria-label={panelConfig.navLabel.next}
          >
            ›
          </button>
        </div>
      </div>
      
      <div className="goals-content">
        <SortableContext 
          id={containerId}
          items={taskIds}
          strategy={verticalListSortingStrategy}
        >
          <div ref={setNodeRef}>
            {tasks.length > 0 ? (
              tasks.map((task) => (
                <SortableTaskItem key={task.id} id={task.id}>
                  <TaskItem 
                    task={task}
                    showDate={false}
                  />
                </SortableTaskItem>
              ))
            ) : (
              <div className="empty-state">
                <p>{panelConfig.emptyStateTitle}</p>
                <p className="empty-hint">{panelConfig.emptyStateHint}</p>
              </div>
            )}
          </div>
        </SortableContext>
        <TaskInput 
          placeholder={panelConfig.placeholder}
          horizon={panelConfig.horizon}
          defaultDate={panelConfig.defaultDate}
          onTaskCreated={() => {
            // Task will be automatically refreshed via data context
          }}
          className="hover-show-input"
        />
      </div>
    </div>
  )
}

UnifiedGoalsPanel.displayName = 'UnifiedGoalsPanel'