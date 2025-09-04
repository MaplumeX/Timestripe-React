import React, { useMemo } from 'react'
import { DayCell } from './DayCell'
import { WeekIndicator } from './WeekIndicator'
import { getWeekNumber, isSameDay } from '../../utils/taskTimeUtils'

interface CalendarGridProps {
  year: number
  month: number
  selectedDate: Date
  onDateChange: (date: Date) => void
}

interface DayData {
  date: Date
  isCurrentMonth: boolean
  isToday: boolean
  isSelected: boolean
}

interface WeekData {
  weekNumber: number
  days: DayData[]
}

export const CalendarGrid: React.FC<CalendarGridProps> = ({
  year,
  month,
  selectedDate,
  onDateChange
}) => {
  const today = useMemo(() => new Date(), [])

  // 生成日历网格数据
  const calendarData = useMemo(() => {
    const firstDayOfMonth = new Date(year, month, 1)
    const startDate = new Date(firstDayOfMonth)
    
    // 调整到周一开始 (getDay()返回0-6，0是周日)
    const dayOfWeek = (firstDayOfMonth.getDay() + 6) % 7 // 转换为周一=0的模式
    startDate.setDate(startDate.getDate() - dayOfWeek)
    
    const weeks: WeekData[] = []
    const current = new Date(startDate)
    
    // 生成6周的数据（足以覆盖任何月份）
    for (let week = 0; week < 6; week++) {
      const weekData: WeekData = {
        weekNumber: getWeekNumber(current),
        days: []
      }
      
      // 生成一周7天的数据
      for (let day = 0; day < 7; day++) {
        const isCurrentMonth = current.getMonth() === month
        const isToday = isSameDay(current, today)
        const isSelected = isSameDay(current, selectedDate)
        
        weekData.days.push({
          date: new Date(current),
          isCurrentMonth,
          isToday,
          isSelected
        })
        
        current.setDate(current.getDate() + 1)
      }
      
      weeks.push(weekData)
      
      // 如果这一周没有当前月份的日期，且我们已经有了当前月份的日期，就停止
      if (week > 0 && weekData.days.every(day => !day.isCurrentMonth)) {
        break
      }
    }
    
    return weeks
  }, [year, month, selectedDate, today])

  const weekdayHeaders = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ]

  return (
    <div className="calendar-grid">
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
      
      <div className="calendar-body">
        {calendarData.map((week, weekIndex) => (
          <div key={`week-${weekIndex}`} className="calendar-week">
            <div className="week-days">
              {week.days.map((dayData, dayIndex) => (
                <DayCell
                  key={`day-${weekIndex}-${dayIndex}`}
                  date={dayData.date}
                  isCurrentMonth={dayData.isCurrentMonth}
                  isToday={dayData.isToday}
                  isSelected={dayData.isSelected}
                  onClick={() => onDateChange(dayData.date)}
                />
              ))}
            </div>
            
            <WeekIndicator 
              weekNumber={week.weekNumber}
              year={year}
              weekStartDate={week.days[0].date}
            />
          </div>
        ))}
      </div>
    </div>
  )
}