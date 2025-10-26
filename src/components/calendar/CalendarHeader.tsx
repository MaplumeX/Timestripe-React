/**
 * 组件：CalendarHeader
 * 职责：展示当前月/年的标题与周起始（Mo–Su）表头。
 * 设计：纯展示组件，无状态逻辑；依赖父组件传入 monthNames 与 weekdayHeaders。
 */
import React from 'react'

/**
 * CalendarHeader 组件入参
 * @property year 年份
 * @property month 月份（0-11）
 * @property monthNames 月份名称数组
 * @property weekdayHeaders 周起始表头（Mo–Su）
 */
interface CalendarHeaderProps {
  year: number
  month: number
  monthNames: string[]
  weekdayHeaders: string[]
}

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
