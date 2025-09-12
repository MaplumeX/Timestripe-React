import React from 'react'
import { TimeContainer } from './TimeContainer'
import { WeekData } from '../../hooks/useCalendarData'
import { useSortState } from '../../hooks/useSortState'
import { SortType, SortDirection } from '../../utils/taskSorting'

interface CalendarWeekProps {
  weekData: WeekData
  onDateChange: (date: Date) => void
  selectedDate: Date
  
  // 排序控制props
  daySortType?: SortType
  daySortDirection?: SortDirection
  onDaySortChange?: (sortType: SortType, direction: SortDirection) => void
  
  weekSortType?: SortType
  weekSortDirection?: SortDirection
  onWeekSortChange?: (sortType: SortType, direction: SortDirection) => void
  
  // 显示控制
  showSortMenus?: boolean
}

/**
 * 日历周行组件
 * 
 * @deprecated 该组件已在统一时间容器重构中废弃
 * 原因：多层组件嵌套降低维护性，功能被TimeContainer完全覆盖
 * 替代方案：CalendarGrid 直接渲染 TimeContainer 数组
 * 
 * 重构变更：
 * 旧: CalendarGrid → CalendarBody → CalendarWeek → TimeContainer (4层)
 * 新: CalendarGrid → TimeContainer[] (2层)
 * 
 * 废弃时间: 2025-09-12
 * 移除计划: 下个主版本更新时移除
 * 
 * 职责：
 * - 渲染单周的布局结构
 * - 管理7个日单元格 + 1个周指示器
 * - 传递数据和事件到子组件
 */
export const CalendarWeek: React.FC<CalendarWeekProps> = ({
  weekData,
  onDateChange,
  
  // 排序控制
  daySortType: externalDaySortType,
  daySortDirection: externalDaySortDirection,
  onDaySortChange: externalOnDaySortChange,
  
  weekSortType: externalWeekSortType,
  weekSortDirection: externalWeekSortDirection,
  onWeekSortChange: externalOnWeekSortChange,
  
  // 显示控制
  showSortMenus = false
}) => {
  // 使用排序状态管理Hook for day cells
  const { currentSortType: dayCurrentSortType, currentSortDirection: dayCurrentSortDirection, handleSortChange: dayHandleSortChange } = useSortState({
    externalSortType: externalDaySortType,
    externalSortDirection: externalDaySortDirection,
    externalOnSortChange: externalOnDaySortChange,
    defaultSortType: 'createdAt',
    defaultSortDirection: 'asc'
  })
  
  // 使用排序状态管理Hook for week indicator
  const { currentSortType: weekCurrentSortType, currentSortDirection: weekCurrentSortDirection, handleSortChange: weekHandleSortChange } = useSortState({
    externalSortType: externalWeekSortType,
    externalSortDirection: externalWeekSortDirection,
    externalOnSortChange: externalOnWeekSortChange,
    defaultSortType: 'createdAt',
    defaultSortDirection: 'asc'
  })

  return (
    <div className="calendar-week">
      <div className="week-days">
        {weekData.days.map((dayData, dayIndex) => (
          <TimeContainer
            key={`day-${dayIndex}`}
            timeType="day"
            date={dayData.date}
            isCurrentMonth={dayData.isCurrentMonth}
            isToday={dayData.isToday}
            isSelected={dayData.isSelected}
            onClick={() => onDateChange(dayData.date)}
            containerId={dayData.containerId}
            tasks={dayData.tasks}
            
            // 排序功能
            sortType={dayCurrentSortType}
            sortDirection={dayCurrentSortDirection}
            onSortChange={dayHandleSortChange}
            showSortMenu={showSortMenus}
            placeholder="Add task..."
          />
        ))}
      </div>
      
      <TimeContainer 
        timeType="week"
        date={weekData.weekStartDate}
        weekNumber={weekData.weekNumber}
        containerId={weekData.weekContainerId}
        tasks={weekData.weekTasks}
        
        // 排序功能
        sortType={weekCurrentSortType}
        sortDirection={weekCurrentSortDirection}
        onSortChange={weekHandleSortChange}
        showSortMenu={showSortMenus}
        placeholder="Add weekly goal..."
      />
    </div>
  )
}