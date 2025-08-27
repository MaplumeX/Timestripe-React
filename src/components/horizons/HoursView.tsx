import React, { useState } from 'react'

export const HoursView: React.FC = () => {
  const [currentDate] = useState(new Date())
  const hours = Array.from({ length: 24 }, (_, i) => i)
  
  const formatHour = (hour: number) => {
    const time = new Date(currentDate)
    time.setHours(hour, 0, 0, 0)
    return time.toLocaleTimeString('en-US', { 
      hour: 'numeric', 
      minute: '2-digit',
      hour12: true 
    })
  }
  
  return (
    <div className="hours-view">
      <div className="view-header">
        <h2>Hours View</h2>
        <p>{currentDate.toLocaleDateString('en-US', { 
          weekday: 'long', 
          year: 'numeric', 
          month: 'long', 
          day: 'numeric' 
        })}</p>
        <p>时间块功能已移除</p>
      </div>
      
      <div className="hours-grid">
        {hours.map(hour => (
          <div key={hour} className="hour-block">
            <div className="hour-time">
              {formatHour(hour)}
            </div>
            <div className="hour-content">
              <div className="add-task-btn">
                + 添加任务 (功能待实现)
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}