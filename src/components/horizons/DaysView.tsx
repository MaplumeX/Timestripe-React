import React, { useState } from 'react'
import { useData } from '../../contexts/DataContext'
import { TaskInput } from '../common/TaskInput'
import { TaskItem } from '../common/TaskItem'
import { ViewNavigation } from '../common/ViewNavigation'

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
        <h3>{date.toLocaleDateString('en-US', { weekday: 'long' })}</h3>
        <span className="date">{date.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}</span>
      </div>
      <div className="column-content">
        {dayTasks.map((task) => (
          <TaskItem 
            key={task.id} 
            task={task} 
            onTaskUpdated={() => {
              // Force refresh of tasks for this day
            }}
            showDate={false}
          />
        ))}
        <TaskInput 
          placeholder="Add..."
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
  const [currentDate, setCurrentDate] = useState(() => {
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    return tomorrow // Position today in second column
  })
  const today = new Date()

  // Calculate days to display (current date and some surrounding days)
  const getAllDays = () => {
    const days = []
    const startDate = new Date(currentDate)
    startDate.setDate(currentDate.getDate() - 2) // Show 2 days before current
    
    for (let i = 0; i < 5; i++) { // Show 5 days total
      const date = new Date(startDate)
      date.setDate(startDate.getDate() + i)
      days.push(date)
    }
    return days
  }

  const allDays = getAllDays()

  const goToPrev = () => {
    setCurrentDate(prevDate => {
      const newDate = new Date(prevDate)
      newDate.setDate(prevDate.getDate() - 1)
      return newDate
    })
  }

  const goToToday = () => {
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    setCurrentDate(tomorrow) // Position today in second column
  }

  const goToNext = () => {
    setCurrentDate(prevDate => {
      const newDate = new Date(prevDate)
      newDate.setDate(prevDate.getDate() + 1)
      return newDate
    })
  }

  // Check if navigation buttons should be disabled
  const isPrevDisabled = false // Can always go back
  const isNextDisabled = false // Can always go forward

  
  return (
    <div className="days-view">
      <div className="scrollable-columns">
        {allDays.map((date, index) => {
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

      <ViewNavigation
        onPrev={goToPrev}
        onToday={goToToday}
        onNext={goToNext}
        todayLabel="Today"
        prevDisabled={isPrevDisabled}
        nextDisabled={isNextDisabled}
      />
    </div>
  )
}