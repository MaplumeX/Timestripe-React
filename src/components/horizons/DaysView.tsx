import React, { useState } from 'react'

export const DaysView: React.FC = () => {
  const [currentDate] = useState(new Date())
  
  const getDaysInMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()
  }
  
  const getFirstDayOfMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay()
  }
  
  const daysInMonth = getDaysInMonth(currentDate)
  const firstDayOfMonth = getFirstDayOfMonth(currentDate)
  
  const days = []
  
  for (let i = 0; i < firstDayOfMonth; i++) {
    days.push(null)
  }
  
  for (let day = 1; day <= daysInMonth; day++) {
    days.push(day)
  }
  
  return (
    <div className="days-view">
      <div className="view-header">
        <h2>Days View</h2>
        <p>{currentDate.toLocaleDateString('en-US', { 
          year: 'numeric', 
          month: 'long' 
        })}</p>
      </div>
      
      <div className="calendar-grid">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
          <div key={day} className="day-header">{day}</div>
        ))}
        
        {days.map((day, index) => (
          <div key={index} className={`day-cell ${day ? 'active' : 'empty'}`}>
            {day && (
              <>
                <div className="day-number">{day}</div>
                <div className="day-tasks">
                  <div className="add-task-btn">+</div>
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}