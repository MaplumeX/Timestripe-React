/**
 * 组件：GoalsPanel
 * 职责：展示年度/月度目标面板，具备导航、排序、创建输入与 DnD 容器能力。
 * 设计：
 * - 配置：依据 timeType 生成 panelConfig（标题、占位、默认日期、导航标签、样式）。
 * - DnD：通过 containerId 声明 droppable，并在 SortableContext 中渲染目标列表。
 * - 排序：ColumnSortMenu 触发外部 onSortChange，状态由上层维护。
 * - 导航：前/后切换通过 onDateChange 通知父级更新年/月上下文。
 */
import React, { useMemo, useCallback } from 'react'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Goal } from '../../types'
import { GoalInput } from '../common/GoalInput'
import { GoalItem } from '../goal/GoalItem'
import { SortableGoalItem } from '../common/SortableGoalItem'
import { ColumnSortMenu } from '../common/ColumnSortMenu'
import { SortType, SortDirection } from '../../utils/goalSorting'

/**
 * GoalsPanel 组件入参
 * @property timeType 面板时间类型：'year' | 'month'
 * @property referenceDate 参考日期（渲染标题/导航基准）
 * @property onDateChange 导航后的日期回调
 * @property containerId DnD 容器ID（calendar-year-... / calendar-month-...）
 * @property goals 目标集合（外部已排序）
 * @property sortType 排序字段
 * @property sortDirection 排序方向
 * @property onSortChange 排序变更回调
 * @property className 额外样式类名
 */
interface GoalsPanelProps {
  timeType: 'year' | 'month'
  referenceDate: Date
  onDateChange: (date: Date) => void
  containerId: string
  goals: Goal[]
  sortType: SortType
  sortDirection: SortDirection
  onSortChange: (sortType: SortType, direction: SortDirection) => void
  className?: string
}

export const GoalsPanel: React.FC<GoalsPanelProps> = ({
  timeType,
  referenceDate,
  onDateChange,
  containerId,
  goals,
  sortType,
  sortDirection,
  onSortChange,
  className = ''
}) => {
  const goalIds = useMemo(() => {
    return goals.map(goal => goal.id)
  }, [goals])
  const panelConfig = useMemo(() => {
    if (timeType === 'year') {
      const year = referenceDate.getFullYear()
      return {
        title: year.toString(),
        horizon: 'years' as const,
        defaultDate: new Date(year, 0, 1),
        placeholder: 'Add yearly goal...',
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
        navLabel: { prev: '上个月', next: '下个月' },
        className: 'monthly-goals-panel'
      }
    }
  }, [timeType, referenceDate])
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
  const { setNodeRef } = useDroppable({
    id: containerId,
  })

  return (
    <div className={`goals-panel ${panelConfig.className} ${className}`}>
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
            onSortChange={onSortChange}
            className="goals-panel-sort"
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
          items={goalIds}
          strategy={verticalListSortingStrategy}
        >
          <div ref={setNodeRef}>
            {goals.length > 0 ? (
              goals.map((goal) => (
                <SortableGoalItem key={goal.id} id={goal.id}>
                  <GoalItem 
                    goal={goal}
                    showDate={false}
                  />
                </SortableGoalItem>
              ))
            ) : null}
          </div>
        </SortableContext>
        <GoalInput 
          placeholder={panelConfig.placeholder}
          horizon={panelConfig.horizon}
          defaultDate={panelConfig.defaultDate}
          onGoalCreated={() => {}}
          className="hover-show-input"
        />
      </div>
    </div>
  )
}

GoalsPanel.displayName = 'GoalsPanel'
