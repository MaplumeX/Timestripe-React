import React, { useState } from 'react'

export const YearsView: React.FC = () => {
  const [currentDate] = useState(new Date())
  
  const currentYear = currentDate.getFullYear()
  const startYear = currentYear - 5
  const years = Array.from({ length: 11 }, (_, i) => startYear + i)
  
  return (
    <div className="years-view">
      <div className="view-header">
        <h2>Years View</h2>
        <p>Long-term planning and vision</p>
      </div>
      
      <div className="years-grid">
        {years.map(year => (
          <div key={year} className={`year-card ${year === currentYear ? 'current' : ''}`}>
            <div className="year-number">{year}</div>
            <div className="year-content">
              <div className="add-task-btn">+ Add Life Goals</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}