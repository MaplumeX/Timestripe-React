/**
 * 组件：DayColumn
 * 职责：展示某一天的根目标列表，支持列头排序与（可选）底部导航。
 * 设计：
 * - 受控/非受控双模式：
 *   - 受控：外部传入 goals/sortType/sortDirection/onSortChange，组件不重复排序，保持外部顺序。
 *   - 非受控：内部从 DataContext 过滤根目标，并按本地排序配置排序。
 * - DnD：通过 props.containerId 作为 droppable 容器 ID，由父级 DndContext 驱动。
 * 约束：仅展示根目标（parentId 为空）。
 * 性能：useMemo 缓存筛选/排序结果与 id 列表，避免重复计算。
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
import { formatDay, formatMonth } from '../../utils/dateUtils'
import { matchesTimeContext } from '../../utils/goalTimeUtils'
import { sortGoalsByField, SortType, SortDirection } from '../../utils/goalSorting'

/**
 * DayColumn 组件入参
 * @property referenceDate 展示与筛选参考日期（默认今日，时分秒会被归零）。
 * @property className 容器额外样式类名。
 * @property containerId DnD 容器 ID（未传时使用 'day-default'）。
 * @property onPrev/onToday/onNext 提供后显示底部导航，分别跳转到前/今/后一日。
 * @property prevDisabled/nextDisabled/todayDisabled 导航禁用态（依据时间边界策略计算）。
 * @property sortType/sortDirection/onSortChange 外部受控的排序配置与回调。
 * @property goals 外部受控提供的目标集合（已排序），组件保持其顺序不再排序。
 */
interface DayColumnProps {
  referenceDate?: Date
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

export const DayColumn: React.FC<DayColumnProps> = memo(({ 
  referenceDate, 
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
  const { dayGoals: allDayGoals } = useData()
  const { dateDisplayMode } = useSettings()
  
  const { currentSortType, currentSortDirection, handleSortChange } = useSortState({
    externalSortType,
    externalSortDirection,
    externalOnSortChange,
    defaultSortType: 'createdAt',
    defaultSortDirection: 'asc'
  })
  
  const displayDate = referenceDate || new Date()
  const normalizedDate = new Date(displayDate)
  normalizedDate.setHours(0, 0, 0, 0)
  
  // 受控：直接使用外部 goals；非受控：从上下文按日期筛选根目标
  const dayGoals = useMemo(() => {
    if (externalGoals) {
      return externalGoals
    }
    
    return allDayGoals.filter(goal => {
      if (goal.parentId) return false
      
      return matchesTimeContext(goal, normalizedDate, 'day')
    })
  }, [allDayGoals, normalizedDate, externalGoals])
  
  // 受控：保持外部顺序；非受控：应用本地排序配置
  const sortedGoals = useMemo(() => {
    if (externalGoals) {
      return dayGoals
    }
    
    return sortGoalsByField(dayGoals, currentSortType, currentSortDirection)
  }, [dayGoals, currentSortType, currentSortDirection, externalGoals])
  
  // DnD 用：目标 id 列表
  const goalIds = useMemo(() => {
    return sortedGoals.map(goal => goal.id)
  }, [sortedGoals])
  
  // 声明可放置区域（与父级 DnDContext 的容器 ID 对应）
  const { setNodeRef } = useDroppable({
    id: containerId || 'day-default',
  })

  return (
    <div className={`time-column ${className} ${onPrev && onToday && onNext ? 'day-column-with-navigation' : ''}`}>
      <div className="column-header">
        <div className="column-title">
          <h3>{formatDay(displayDate, dateDisplayMode)}</h3>
          <span className="date">{formatMonth(displayDate, dateDisplayMode)} {displayDate.getDate()}</span>
        </div>
        <div className="column-header-actions">
          <ColumnSortMenu
            currentSort={currentSortType}
            currentDirection={currentSortDirection}
            onSortChange={handleSortChange}
            className="day-column-sort"
          />
        </div>
      </div>
      <div className="column-content">
        <SortableContext 
          id={containerId || 'day-default'}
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
          defaultDate={displayDate}
          horizon="days"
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
          className="day-column-navigation"
        />
      )}
    </div>
  )
})

DayColumn.displayName = 'DayColumn'
