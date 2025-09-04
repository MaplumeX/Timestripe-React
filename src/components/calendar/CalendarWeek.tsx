import React from 'react'
import { DayCell } from './DayCell'
import { WeekIndicator } from './WeekIndicator'
import { WeekData } from '../../hooks/useCalendarData'

interface CalendarWeekProps {
  weekData: WeekData
  onDateChange: (date: Date) => void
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
  onDateChange
}) => {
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
          />
        ))}
      </div>
      
      <WeekIndicator 
        weekNumber={weekData.weekNumber}
        weekStartDate={weekData.weekStartDate}
        containerId={weekData.weekContainerId}
        tasks={weekData.weekTasks}
      />
    </div>
  )
}