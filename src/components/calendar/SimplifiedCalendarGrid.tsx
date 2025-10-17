import React, { useMemo } from 'react'
import { Goal, SortType, SortDirection } from '../../types'
import { CalendarHeader } from './CalendarHeader'
import { TimeContainer } from './TimeContainer'
import { useCalendarData } from '../../hooks/useCalendarData'

interface SimplifiedCalendarGridProps {
  year: number
  month: number
  selectedDate: Date
  onDateChange: (date: Date) => void
  containerGoals: Record<string, Goal[]>
  showSortMenus?: boolean
  sortStates: Record<string, { type: SortType; direction: SortDirection }>
  onSortChange: (containerId: string, sortType: SortType, direction: SortDirection) => void
}

/**
 * 简化版日历网格组件 - Calendar模块重构
 * 
 * 设计目标：
 * - 移除CalendarDataProvider依赖，直接使用传入数据
 * - 简化数据流为2层：props → 组件渲染
 * - 保持原有的UI和交互体验
 * - 与Horizons架构对齐的数据传递模式
 * 
 * 架构简化：
 * - 移除复杂的Provider模式
 * - 直接使用useCalendarData获取布局数据
 * - 目标数据完全来自外部传入
 * - 排序状态外部管理，内部仅负责UI展示
 */
export const SimplifiedCalendarGrid: React.FC<SimplifiedCalendarGridProps> = ({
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

  // 读取排序状态：仅使用统一的 calendar-* 容器ID
  const getSortStateFor = (containerId: string): { type: SortType; direction: SortDirection } => {
    return sortStates[containerId] || { type: 'createdAt', direction: 'asc' }
  }

  // 使用useCalendarData获取布局信息，但不处理目标数据
  const { weeks, monthNames, weekdayHeaders } = useCalendarData({
    year,
    month,
    selectedDate,
    today,
    containerGoals, // 传入用于生成容器ID，但不用于目标分组
    dayGoals: [], // 空数组，因为目标数据从外部传入
    weekGoals: [] // 空数组，因为目标数据从外部传入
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
            {/* 7个日容器 */}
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
            
            {/* 1个周容器 */}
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

SimplifiedCalendarGrid.displayName = 'SimplifiedCalendarGrid'
