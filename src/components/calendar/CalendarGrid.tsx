/**
 * 组件：CalendarGrid
 * 职责：渲染月历网格（周行/日列）与每周汇总容器，承载 TimeContainer。
 * 设计：
 * - 数据：useCalendarData 生成 weeks、monthNames、weekdayHeaders，并为每格提供容器ID。
 * - 排序：从 sortStates 派生每个容器（day/week）的排序配置，传递给 TimeContainer。
 * - 交互：点击日期触发 onDateChange；拖拽在子 TimeContainer 中处理。
 * 性能：
 * - useMemo 仅缓存 today 等静态派生，避免重复创建。
 */
import React, { useMemo } from 'react'
import { Goal, SortType, SortDirection } from '../../types'
import { CalendarHeader } from './CalendarHeader'
import { TimeContainer } from './TimeContainer'
import { useCalendarData } from '../../hooks/useCalendarData'

/**
 * CalendarGrid 组件入参
 * @property year 年份
 * @property month 月份（0-11）
 * @property selectedDate 当前选中日期
 * @property onDateChange 日期点击/切换回调
 * @property containerGoals 各容器ID到目标集合的映射
 * @property showSortMenus 是否显示排序菜单（默认 true）
 * @property sortStates 各容器ID到排序状态的映射
 * @property onSortChange 容器排序回调
 */
interface CalendarGridProps {
  year: number
  month: number
  selectedDate: Date
  onDateChange: (date: Date) => void
  containerGoals: Record<string, Goal[]>
  showSortMenus?: boolean
  sortStates: Record<string, { type: SortType; direction: SortDirection }>
  onSortChange: (containerId: string, sortType: SortType, direction: SortDirection) => void
}

export const CalendarGrid: React.FC<CalendarGridProps> = ({
  year,
  month,
  selectedDate,
  onDateChange,
  containerGoals,
  showSortMenus = true,
  sortStates,
  onSortChange
}) => {
  const today = useMemo(() => new Date(), [])

  const getSortStateFor = (containerId: string): { type: SortType; direction: SortDirection } => {
    return sortStates[containerId] || { type: 'createdAt', direction: 'asc' }
  }

  const { weeks, monthNames, weekdayHeaders } = useCalendarData({
    year,
    month,
    selectedDate,
    today,
    containerGoals,
    dayGoals: [],
    weekGoals: []
  })

  return (
    <div className="calendar-grid">
      <CalendarHeader
        year={year}
        month={month}
        monthNames={monthNames}
        weekdayHeaders={weekdayHeaders}
      />
      
      <div className="calendar-body">
        {weeks.map((weekData, weekIndex) => (
          <div key={`week-${weekIndex}`} className="calendar-week">
            {weekData.days.map((dayData: any) => {
              const dayGoals = containerGoals[dayData.containerId] || []
              const daySortState = getSortStateFor(dayData.containerId)
              
              return (
                <TimeContainer
                  key={dayData.containerId}
                  timeType="day"
                  date={dayData.date}
                  containerId={dayData.containerId}
                  goals={dayGoals}
                  isCurrentMonth={dayData.isCurrentMonth}
                  isToday={dayData.isToday}
                  isSelected={dayData.isSelected}
                  onClick={() => onDateChange(dayData.date)}
                  showSortMenu={showSortMenus}
                  sortType={daySortState.type}
                  sortDirection={daySortState.direction}
                  onSortChange={(sortType, direction) => 
                    onSortChange(dayData.containerId, sortType, direction)
                  }
                />
              )
            })}
            
            {(() => {
              const weekGoals = containerGoals[weekData.weekContainerId] || []
              const weekSortState = getSortStateFor(weekData.weekContainerId)
              
              return (
                <TimeContainer
                  key={weekData.weekContainerId}
                  timeType="week"
                  date={weekData.weekStartDate}
                  containerId={weekData.weekContainerId}
                  goals={weekGoals}
                  weekNumber={weekData.weekNumber}
                  showSortMenu={showSortMenus}
                  sortType={weekSortState.type}
                  sortDirection={weekSortState.direction}
                  onSortChange={(sortType, direction) => 
                    onSortChange(weekData.weekContainerId, sortType, direction)
                  }
                />
              )
            })()}
          </div>
        ))}
      </div>
    </div>
  )
}

CalendarGrid.displayName = 'CalendarGrid'
