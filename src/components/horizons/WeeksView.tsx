import React, { useState } from 'react'

export const WeeksView: React.FC = () => {
  const [currentDate] = useState(new Date())
  
  const getWeeksInYear = (year: number) => {
    const firstDayOfYear = new Date(year, 0, 1)
    const lastDayOfYear = new Date(year, 11, 31)
    const daysInYear = (lastDayOfYear.getTime() - firstDayOfYear.getTime()) / (1000 * 60 * 60 * 24) + 1
    return Math.ceil(daysInYear / 7)
  }
  
  const getCurrentWeek = (date: Date) => {
    const startOfYear = new Date(date.getFullYear(), 0, 1)
    const diff = date.getTime() - startOfYear.getTime()
    const days = Math.floor(diff / (1000 * 60 * 60 * 24))
    return Math.ceil((days + startOfYear.getDay() + 1) / 7)
  }
  
  const currentWeek = getCurrentWeek(currentDate)
  const totalWeeks = getWeeksInYear(currentDate.getFullYear())
  
  return (
    <div className="weeks-view">
      <div className="view-header">
        <h2>Weeks View</h2>
        <p>{currentDate.getFullYear()} - Week {currentWeek} of {totalWeeks}</p>
      </div>
      
      <div className="weeks-grid">
        {Array.from({ length: 12 }, (_, i) => {
          const weekStart = (currentWeek - 1) + (i - 5)
          const weekNumber = weekStart + 1
          
          return (
            <div key={i} className={`week-card ${weekNumber === currentWeek ? 'current' : ''}`}>
              <div className="week-number">Week {weekNumber}</div>
              <div className="week-dates">
                {weekStart >= 0 && weekStart < totalWeeks && (
                  <div className="add-task-btn">+ Add Tasks</div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}