import React, { useState } from 'react'

export const MonthsView: React.FC = () => {
  const [currentDate] = useState(new Date())
  
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ]
  
  const currentMonth = currentDate.getMonth()
  
  return (
    <div className="months-view">
      <div className="view-header">
        <h2>Months View</h2>
        <p>{currentDate.getFullYear()}</p>
      </div>
      
      <div className="months-grid">
        {months.map((month, index) => (
          <div key={index} className={`month-card ${index === currentMonth ? 'current' : ''}`}>
            <div className="month-name">{month}</div>
            <div className="month-content">
              <div className="add-task-btn">+ Add Goals</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}