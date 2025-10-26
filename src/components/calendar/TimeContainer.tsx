/**
 * 组件：TimeContainer
 * 职责：统一“日/周”容器的 UI 与 DnD 区域，支持排序菜单与快速创建输入。
 * 设计：
 * - DnD：通过 props.containerId 声明 droppable；在 SortableContext 中渲染目标列表。
 * - 受控：由外部提供 goals/排序/点击等，内部不管理数据源，仅做展示与交互委托。
 * - 变体：timeType='day'|'week' 控制样式、标签与输入 horizon。
 * 性能：React.memo + useMemo 缓存类名、ID 列表与当前时间段标记。
 */
import React, { useMemo, memo } from 'react'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { Goal, TimeType, SortType, SortDirection } from '../../types'
import { GoalInput } from '../common/GoalInput'
import { GoalItem } from '../goal/GoalItem'
import { SortableGoalItem } from '../common/SortableGoalItem'
import { ColumnSortMenu } from '../common/ColumnSortMenu'
import { getWeekNumber } from '../../utils/goalTimeUtils'

/**
 * TimeContainer 组件入参
 * @property timeType 时间类型：'day' | 'week'
 * @property date 对应时间点（日/周起点）
 * @property containerId DnD 容器ID（calendar-day-... / calendar-week-...）
 * @property goals 目标集合（外部已排序）
 * @property isCurrentMonth 是否属于当前月份（仅 day）
 * @property isToday 是否为今天（仅 day）
 * @property isSelected 是否为当前选中日（仅 day）
 * @property onClick 点击容器回调（常用于选中某日）
 * @property weekNumber 周序号（可选；未提供时自动计算）
 * @property title 头部标题（周容器可覆盖 Wxx）
 * @property sortType 排序字段
 * @property sortDirection 排序方向
 * @property onSortChange 排序变化回调（透传到上层状态）
 * @property className 额外样式类名
 * @property showSortMenu 是否渲染排序菜单
 * @property placeholder 目标输入占位文案
 */
interface TimeContainerProps {
  timeType: TimeType
  date: Date
  containerId: string
  goals: Goal[]
  isCurrentMonth?: boolean
  isToday?: boolean
  isSelected?: boolean
  onClick?: () => void
  weekNumber?: number
  title?: string
  sortType?: SortType
  sortDirection?: SortDirection
  onSortChange?: (sortType: SortType, direction: SortDirection) => void
  className?: string
  showSortMenu?: boolean
  placeholder?: string
}

export const TimeContainer: React.FC<TimeContainerProps> = memo(({
  timeType,
  date,
  containerId,
  goals: externalGoals,
  
  isCurrentMonth = true,
  isToday = false,
  isSelected = false,
  onClick,
  weekNumber,
  title,
  sortType = 'createdAt',
  sortDirection = 'asc',
  onSortChange,
  className = '',
  showSortMenu = false,
  placeholder
}) => {
  const horizon = timeType === 'day' ? 'days' : 'weeks'
  const defaultPlaceholder = timeType === 'day' ? "Add goal..." : "Add weekly goal..."
  const finalGoals = externalGoals

  const isCurrentTimePeriod = useMemo(() => {
    if (timeType === 'day') {
      return isToday
    } else {
      const today = new Date()
      const currentWeekNumber = getWeekNumber(today)
      const currentYear = today.getFullYear()
      const dateYear = date.getFullYear()
      const calculatedWeekNumber = weekNumber || getWeekNumber(date)
      
      return currentWeekNumber === calculatedWeekNumber && currentYear === dateYear
    }
  }, [timeType, isToday, weekNumber, date])

  const goalIds = useMemo(() => {
    return finalGoals.map(goal => goal.id)
  }, [finalGoals])
  const { setNodeRef } = useDroppable({
    id: containerId,
  })

  const containerClassName = useMemo(() => {
    const baseClasses = [
      'time-container',
      className,
    ]
    
    if (timeType === 'day') {
      baseClasses.push(
        'time-container--day',
        isCurrentMonth ? 'current-month' : 'other-month',
        isToday ? 'today' : '',
        isSelected ? 'selected' : '',
        finalGoals.length > 0 ? 'has-goals' : ''
      )
    } else {
      baseClasses.push(
        'time-container--week',
        isCurrentTimePeriod ? 'current-week-indicator' : ''
      )
    }
    
    return baseClasses.filter(Boolean).join(' ')
  }, [timeType, className, isCurrentMonth, isToday, isSelected, finalGoals.length, isCurrentTimePeriod])
  // 头部：根据变体渲染日期/周信息与排序菜单
  const renderTimeHeader = () => {
    if (timeType === 'day') {
      return (
        <div className="time-header day-header">
          <span className="time-label day-number">{date.getDate()}</span>
          {showSortMenu && (
            <ColumnSortMenu
              currentSort={sortType}
              currentDirection={sortDirection}
              onSortChange={onSortChange || (() => {})}
              className="time-sort"
            />
          )}
        </div>
      )
    } else {
      const calculatedWeekNumber = weekNumber || getWeekNumber(date)
      return (
        <div className="time-header week-info">
          <div className={`time-label week-label ${isCurrentTimePeriod ? 'current-week' : ''}`}>
            {title || `W${calculatedWeekNumber}`}
          </div>
          {showSortMenu && (
            <ColumnSortMenu
              currentSort={sortType}
              currentDirection={sortDirection}
              onSortChange={onSortChange || (() => {})}
              className="time-sort"
            />
          )}
        </div>
      )
    }
  }
  // 目标区域：拖拽列表 + 输入区域
  const renderGoalsContainer = () => {
    const goalsClassName = timeType === 'day' 
      ? 'time-goals day-goals' 
      : 'time-goals week-goals'
    const inputContainerClassName = timeType === 'day' 
      ? 'c-goal-input__container c-goal-input__container--day' 
      : 'c-goal-input__container c-goal-input__container--week'
    
    return (
      <div className={goalsClassName}>
        <SortableContext 
          id={containerId}
          items={goalIds}
          strategy={verticalListSortingStrategy}
        >
          <div ref={setNodeRef}>
            {finalGoals.map((goal) => (
              <SortableGoalItem key={goal.id} id={goal.id}>
                <GoalItem 
                  goal={goal}
                  showDate={false}
                  onGoalUpdated={() => {}}
                />
              </SortableGoalItem>
            ))}
          </div>
        </SortableContext>
        <div className={inputContainerClassName}>
          <GoalInput 
            placeholder={placeholder || defaultPlaceholder}
            horizon={horizon}
            defaultDate={date}
            onGoalCreated={() => {}}
            className="hover-show-input c-goal-input--compact"
          />
        </div>
      </div>
    )
  }

  return (
    <div className={containerClassName} onClick={onClick}>
      {renderTimeHeader()}
      {renderGoalsContainer()}
    </div>
  )
})

TimeContainer.displayName = 'TimeContainer'
