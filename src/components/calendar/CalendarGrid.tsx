import React, { useMemo } from 'react'
import { useData } from '../../contexts/DataContext'
import { Task } from '../../types'
import { DayCell } from './DayCell'
import { WeekIndicator } from './WeekIndicator'
import { getWeekNumber, isSameDay } from '../../utils/taskTimeUtils'
import { matchesTimeContext } from '../../utils/taskTimeUtils'
import { sortTasksByField } from '../../utils/taskSorting'

interface CalendarGridProps {
  year: number
  month: number
  selectedDate: Date
  onDateChange: (date: Date) => void
  // 拖拽相关props - 支持为每个日期提供任务数据
  containerTasks?: Record<string, Task[]>
}

interface DayData {
  date: Date
  isCurrentMonth: boolean
  isToday: boolean
  isSelected: boolean
  containerId: string
  tasks: Task[]
}

interface WeekData {
  weekNumber: number
  days: DayData[]
  weekStartDate: Date
  weekContainerId: string
  weekTasks: Task[]
}

export const CalendarGrid: React.FC<CalendarGridProps> = ({
  year,
  month,
  selectedDate,
  onDateChange,
  containerTasks
}) => {
  const { dayTasks } = useData()
  const today = useMemo(() => new Date(), [])

  // 生成日历网格数据，并为每个日期生成容器ID和任务数据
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
      const weekStartDate = new Date(current)
      const weekNumber = getWeekNumber(current)
      const weekContainerId = `week-${weekStartDate.getFullYear()}-${weekNumber}`
      
      // 获取当周的任务数据
      let weekTasksForWeek: Task[] = []
      if (containerTasks && containerTasks[weekContainerId]) {
        weekTasksForWeek = containerTasks[weekContainerId]
      }
      
      const weekData: WeekData = {
        weekNumber,
        days: [],
        weekStartDate,
        weekContainerId,
        weekTasks: weekTasksForWeek
      }
      
      // 生成1周7天的数据
      for (let day = 0; day < 7; day++) {
        const isCurrentMonth = current.getMonth() === month
        const isToday = isSameDay(current, today)
        const isSelected = isSameDay(current, selectedDate)
        const currentDateCopy = new Date(current)
        
        // 生成容器ID
        const containerId = `day-${currentDateCopy.getFullYear()}-${currentDateCopy.getMonth()}-${currentDateCopy.getDate()}`
        
        // 获取当天的任务数据
        let dayTasksForDate: Task[] = []
        if (containerTasks && containerTasks[containerId]) {
          dayTasksForDate = containerTasks[containerId]
        } else {
          // 后备方案：从全部dayTasks中过滤
          const allDayTasksFiltered = dayTasks.filter(task => 
            !task.parentId && matchesTimeContext(task, currentDateCopy, 'day')
          )
          dayTasksForDate = sortTasksByField(allDayTasksFiltered, 'createdAt', 'asc')
        }
        
        weekData.days.push({
          date: currentDateCopy,
          isCurrentMonth,
          isToday,
          isSelected,
          containerId,
          tasks: dayTasksForDate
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
  }, [year, month, selectedDate, today, containerTasks, dayTasks])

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
                  containerId={dayData.containerId}
                  tasks={dayData.tasks}
                />
              ))}
            </div>
            
            <WeekIndicator 
              weekNumber={week.weekNumber}
              year={year}
              weekStartDate={week.weekStartDate}
              containerId={week.weekContainerId}
              tasks={week.weekTasks}
            />
          </div>
        ))}
      </div>
    </div>
  )
}