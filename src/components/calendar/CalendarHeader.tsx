import React from 'react'

interface CalendarHeaderProps {
  year: number
  month: number
  monthNames: string[]
  weekdayHeaders: string[]
}

/**
 * 日历表头组件
 * 
 * 职责：
 * - 渲染月份标题
 * - 渲染星期头部标签
 * - 纯展示组件，无状态逻辑
 */
export const CalendarHeader: React.FC<CalendarHeaderProps> = ({
  year,
  month,
  monthNames,
  weekdayHeaders
}) => {
  return (
    <div className="calendar-header">
      <h2 className="calendar-title">
        {monthNames[month]} {year}
      </h2>
      
      <div className="calendar-weekdays">
        {weekdayHeaders.map(day => (
          <div key={day} className="weekday-header">
            {day}
          </div>
        ))}
        <div className="week-column-header">Week</div>
      </div>
    </div>
  )
}