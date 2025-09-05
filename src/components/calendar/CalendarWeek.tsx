import React from 'react'
import { DayCell } from './DayCell'
import { WeekIndicator } from './WeekIndicator'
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
 * 职责：
 * - 渲染单周的布局结构
 * - 管理7个日单元格 + 1个周指示器
 * - 传递数据和事件到子组件
 */
export const CalendarWeek: React.FC<CalendarWeekProps> = ({
  weekData,
  onDateChange,
  selectedDate,
  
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
          <DayCell
            key={`day-${dayIndex}`}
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
      
      <WeekIndicator 
        weekNumber={weekData.weekNumber}
        weekStartDate={weekData.weekStartDate}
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