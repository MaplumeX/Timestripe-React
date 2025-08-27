import React, { useState } from 'react'
import { useData } from '../../contexts/DataContext'
import { useSettings } from '../../contexts/SettingsContext'
import { TaskInput } from '../common/TaskInput'
import { TaskItem } from '../common/TaskItem'
import { ViewNavigation } from '../common/ViewNavigation'
import { formatYear } from '../../utils/dateUtils'

export const YearsView: React.FC = () => {
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear() + 1) // Position current year in second column
  const { yearTasks } = useData()
  const { dateDisplayMode } = useSettings()
  
  
  const getYearData = (year: number) => {
    const yearStart = new Date(year, 0, 1)
    const yearEnd = new Date(year, 11, 31, 23, 59, 59, 999)
    
    const tasksForYear = yearTasks.filter(task => {
      // 只显示根任务（没有父任务的任务），子任务通过TaskItem递归渲染
      if (task.parentId) return false
      
      if (!task.createdAt) return false
      const taskDate = new Date(task.createdAt)
      return taskDate >= yearStart && taskDate <= yearEnd
    })
    
    return { tasksForYear }
  }
  
  // Calculate years to display
  const getAllYears = () => {
    const years = []
    const startYearNum = Math.max(new Date().getFullYear() - 10, currentYear - 2) // Start 2 years before current
    
    for (let i = 0; i < 5; i++) { // Show 5 years total
      const year = startYearNum + i
      if (year >= new Date().getFullYear() - 10 && year <= new Date().getFullYear() + 10) {
        years.push(year)
      }
    }
    return years
  }

  const allYears = getAllYears()

  const goToPrev = () => {
    setCurrentYear(prev => Math.max(new Date().getFullYear() - 20, prev - 1))
  }

  const goToToday = () => {
    setCurrentYear(new Date().getFullYear() + 1) // Position current year in second column
  }

  const goToNext = () => {
    setCurrentYear(prev => Math.min(new Date().getFullYear() + 10, prev + 1))
  }

  // Check if navigation buttons should be disabled
  const isPrevDisabled = currentYear <= new Date().getFullYear() - 20
  const isNextDisabled = currentYear >= new Date().getFullYear() + 10
  
  // Check if Today button should be disabled (when current year is already in second column)
  const isTodayDisabled = () => {
    const today = new Date()
    const currentYearNum = today.getFullYear()
    
    return currentYear === currentYearNum + 1
  }

  
  return (
    <div className="years-view">
      <div className="scrollable-columns">
        {allYears.map(year => {
          const { tasksForYear } = getYearData(year)
          const today = new Date()
          const isCurrentYear = year === today.getFullYear()
          
          return (
            <div key={year} className={`time-column ${isCurrentYear ? 'current-year' : ''}`}>
              <div className="column-header">
                <h3>{formatYear(new Date(year, 0, 1), dateDisplayMode)}</h3>
                <span className="date-range">&nbsp;</span>
              </div>
              <div className="column-content">
                {tasksForYear.map((task) => (
                  <TaskItem 
                    key={task.id} 
                    task={task} 
                    onTaskUpdated={() => {
                      // Force refresh of tasks for this year
                    }}
                    showDate={false}
                  />
                ))}
                
                <TaskInput 
                  placeholder="Add..."
                  defaultDate={new Date(year, 0, 1)}
                  horizon="years"
                  onTaskCreated={() => {
                    // Force refresh of tasks for this year
                  }}
                />
              </div>
            </div>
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
        todayDisabled={isTodayDisabled()}
      />
    </div>
  )
}