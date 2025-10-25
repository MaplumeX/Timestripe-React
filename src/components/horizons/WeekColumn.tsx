/**
 * 组件：WeekColumn
 * 职责：展示某一周的根目标列表，支持列头排序与（可选）底部导航。
 * 设计：
 * - 受控/非受控双模式（逻辑同 DayColumn）。
 * - DnD：通过 props.containerId 作为 droppable 容器 ID。
 * - 标题：默认以周序号 + 年份展示，可通过 props.title 覆盖。
 * 性能：useMemo 缓存筛选/排序结果与 id 列表。
 */
import React, { useMemo, memo } from 'react'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { useData } from '../../contexts/DataContext'
import { useSettings } from '../../contexts/SettingsContext'
import { GoalInput } from '../common/GoalInput'
import { GoalItem } from '../goal/GoalItem'
import { SortableGoalItem } from '../common/SortableGoalItem'
import { ColumnSortMenu } from '../common/ColumnSortMenu'
import { ViewNavigation } from '../common/ViewNavigation'
import { useSortState } from '../../hooks/useSortState'
import { formatMonth } from '../../utils/dateUtils'
import { matchesTimeContext, getWeekStart, getWeekNumber } from '../../utils/goalTimeUtils'
import { sortGoalsByField, SortType, SortDirection } from '../../utils/goalSorting'

/**
 * WeekColumn 组件入参
 * @property referenceDate 展示与筛选参考日期（用于计算周起始与周序号）。
 * @property title 列标题（未提供时默认 W{周序号}, {年}）。
 * @property className 容器额外样式类名。
 * @property containerId DnD 容器 ID（未传时使用 'week-default'）。
 * @property onPrev/onToday/onNext 导航回调；与禁用态 prevDisabled/nextDisabled/todayDisabled 配合使用。
 * @property sortType/sortDirection/onSortChange 外部受控的排序配置与回调。
 * @property goals 外部受控提供的目标集合（已排序）。
 */
interface WeekColumnProps {
  referenceDate?: Date
  title?: string
  className?: string
  containerId?: string
  onPrev?: () => void
  onToday?: () => void
  onNext?: () => void
  prevDisabled?: boolean
  nextDisabled?: boolean
  todayDisabled?: boolean
  sortType?: SortType
  sortDirection?: SortDirection
  onSortChange?: (sortType: SortType, direction: SortDirection) => void
  goals?: any[]
}

export const WeekColumn: React.FC<WeekColumnProps> = memo(({ 
  referenceDate, 
  title,
  className = '',
  containerId,
  onPrev,
  onToday,
  onNext,
  prevDisabled = false,
  nextDisabled = false,
  todayDisabled = false,
  sortType: externalSortType,
  sortDirection: externalSortDirection,
  onSortChange: externalOnSortChange,
  goals: externalGoals
}) => {
  const { weekGoals } = useData()
  const { dateDisplayMode } = useSettings()
  
  const { currentSortType, currentSortDirection, handleSortChange } = useSortState({
    externalSortType,
    externalSortDirection,
    externalOnSortChange,
    defaultSortType: 'createdAt',
    defaultSortDirection: 'asc'
  })
  
  const baseDate = referenceDate || new Date()
  const startOfWeek = getWeekStart(baseDate)
  const endOfWeek = new Date(startOfWeek)
  endOfWeek.setDate(startOfWeek.getDate() + 6)
  endOfWeek.setHours(23, 59, 59, 999)
  
  // 受控：直接使用外部 goals；非受控：从上下文按周筛选根目标
  const goalsForWeek = useMemo(() => {
    if (externalGoals) {
      return externalGoals
    }
    
    return weekGoals.filter(goal => {
      if (goal.parentId) return false
      
      return matchesTimeContext(goal, baseDate, 'week')
    })
  }, [weekGoals, baseDate, externalGoals])
  
  // 受控：保持外部顺序；非受控：应用本地排序配置
  const sortedGoals = useMemo(() => {
    if (externalGoals) {
      return goalsForWeek
    }
    
    return sortGoalsByField(goalsForWeek, currentSortType, currentSortDirection)
  }, [goalsForWeek, currentSortType, currentSortDirection, externalGoals])
  
  // DnD 用：目标 id 列表
  const goalIds = useMemo(() => {
    return sortedGoals.map(goal => goal.id)
  }, [sortedGoals])
  
  // 声明可放置区域（与父级 DnDContext 的容器 ID 对应）
  const { setNodeRef } = useDroppable({
    id: containerId || 'week-default',
  })

  const weekNumber = getWeekNumber(startOfWeek)
  const defaultTitle = `W${weekNumber}, ${baseDate.getFullYear()}`

  return (
    <div className={`time-column ${className} ${onPrev && onToday && onNext ? 'week-column-with-navigation' : ''}`}>
      <div className="column-header">
        <div className="column-title">
          <h3>{title || defaultTitle}</h3>
          <span className="date-range">
            {formatMonth(startOfWeek, dateDisplayMode)} {startOfWeek.getDate()} – {formatMonth(endOfWeek, dateDisplayMode)} {endOfWeek.getDate()}
          </span>
        </div>
        <div className="column-header-actions">
          <ColumnSortMenu
            currentSort={currentSortType}
            currentDirection={currentSortDirection}
            onSortChange={handleSortChange}
            className="week-column-sort"
          />
        </div>
      </div>
      <div className="column-content">
        <SortableContext 
          id={containerId || 'week-default'}
          items={goalIds}
          strategy={verticalListSortingStrategy}
        >
          <div ref={setNodeRef}>
            {sortedGoals.map((goal) => (
              <SortableGoalItem key={goal.id} id={goal.id}>
                <GoalItem 
                  goal={goal} 
                  onGoalUpdated={() => {
                  }}
                  showDate={false}
                />
              </SortableGoalItem>
            ))}
          </div>
        </SortableContext>
        <GoalInput 
          placeholder="Add..."
          defaultDate={startOfWeek}
          horizon="weeks"
          onGoalCreated={() => {
          }}
        />
      </div>
      {onPrev && onToday && onNext && (
        <ViewNavigation
          onPrev={onPrev}
          onToday={onToday}
          onNext={onNext}
          todayLabel="Today"
          prevDisabled={prevDisabled}
          nextDisabled={nextDisabled}
          todayDisabled={todayDisabled}
          className="week-column-navigation"
        />
      )}
    </div>
  )
})

WeekColumn.displayName = 'WeekColumn'
