import React, { useState } from 'react'
import { YearlyGoalsPanel } from './YearlyGoalsPanel'
import { MonthlyGoalsPanel } from './MonthlyGoalsPanel'
import { CalendarGrid } from './CalendarGrid'
import './CalendarView.css'

interface CalendarViewProps {
  selectedDate?: Date
  onDateChange?: (date: Date) => void
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  selectedDate: initialSelectedDate,
  onDateChange
}) => {
  const [selectedDate, setSelectedDate] = useState(initialSelectedDate || new Date())
  const [currentYear, setCurrentYear] = useState(selectedDate.getFullYear())
  const [currentMonth, setCurrentMonth] = useState(selectedDate.getMonth())

  const handleDateChange = (date: Date) => {
    setSelectedDate(date)
    setCurrentYear(date.getFullYear())
    setCurrentMonth(date.getMonth())
    onDateChange?.(date)
  }

  const handleYearChange = (year: number) => {
    setCurrentYear(year)
    const newDate = new Date(selectedDate)
    newDate.setFullYear(year)
    setSelectedDate(newDate)
    onDateChange?.(newDate)
  }

  const handleMonthChange = (month: number) => {
    let targetYear = currentYear
    
    // 处理跨年的月份变化
    if (month < 0) {
      targetYear = currentYear - 1
      month = 11
    } else if (month > 11) {
      targetYear = currentYear + 1
      month = 0
    }
    
    setCurrentMonth(month)
    setCurrentYear(targetYear)
    
    const newDate = new Date(selectedDate)
    newDate.setFullYear(targetYear)
    newDate.setMonth(month)
    setSelectedDate(newDate)
    onDateChange?.(newDate)
  }

  return (
    <div className="calendar-view">
      <div className="calendar-top-section">
        <YearlyGoalsPanel 
          year={currentYear}
          onYearChange={handleYearChange}
        />
      </div>
      
      <div className="calendar-middle-section">
        <MonthlyGoalsPanel 
          year={currentYear}
          month={currentMonth}
          onMonthChange={handleMonthChange}
        />
      </div>
      
      <div className="calendar-bottom-section">
        <CalendarGrid 
          year={currentYear}
          month={currentMonth}
          selectedDate={selectedDate}
          onDateChange={handleDateChange}
        />
      </div>
    </div>
  )
}