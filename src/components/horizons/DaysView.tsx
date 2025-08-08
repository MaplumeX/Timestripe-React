import React, { useState } from 'react'
import { useData } from '../../contexts/DataContext'
import { TaskInput } from '../common/TaskInput'
import { TaskItem } from '../common/TaskItem'

interface DayColumnProps {
  date: Date
  isToday?: boolean
}

const DayColumn: React.FC<DayColumnProps> = ({ date, isToday }) => {
  const { dayTasks: allDayTasks } = useData()
  
  const dayStart = new Date(date)
  dayStart.setHours(0, 0, 0, 0)
  
  const dayEnd = new Date(date)
  dayEnd.setHours(23, 59, 59, 999)
  
  const dayTasks = allDayTasks.filter(task => {
    if (!task.dueDate) return false
    const taskDate = new Date(task.dueDate)
    return taskDate >= dayStart && taskDate <= dayEnd
  })

  return (
    <div className={`time-column ${isToday ? 'today-column' : ''}`}>
      <div className="column-header">
        <h3>{date.toLocaleDateString('en-US', { weekday: 'short' })}</h3>
        <span className="date">{date.getDate()}</span>
      </div>
      <div className="column-content">
        {dayTasks.map((task) => (
          <TaskItem 
            key={task.id} 
            task={task} 
            onTaskUpdated={() => {
              // Force refresh of tasks for this day
            }}
            showDate={true}
          />
        ))}
        <TaskInput 
          placeholder="Add task..."
          defaultDate={date}
          horizon="days"
          onTaskCreated={() => {
            // Force refresh of tasks for this day
          }}
        />
      </div>
    </div>
  )
}

export const DaysView: React.FC = () => {
  const [currentDate] = useState(new Date())
  const today = new Date()
  
  const getDaysInMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()
  }
  
  const daysInMonth = getDaysInMonth(currentDate)
  
  const days = []
  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(currentDate.getFullYear(), currentDate.getMonth(), day)
    days.push(date)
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
      
      <div className="days-columns">
        {days.map((date, index) => {
          const isToday = date.toDateString() === today.toDateString()
          return (
            <DayColumn 
              key={index} 
              date={date} 
              isToday={isToday}
            />
          )
        })}
      </div>
    </div>
  )
}