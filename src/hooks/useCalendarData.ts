import { useMemo } from 'react'
import { Task } from '../types'
import { getWeekNumber, isSameDay, matchesTimeContext } from '../utils/taskTimeUtils'
import { sortTasksByField } from '../utils/taskSorting'

export interface DayData {
  date: Date
  isCurrentMonth: boolean
  isToday: boolean
  isSelected: boolean
  containerId: string
  tasks: Task[]
}

export interface WeekData {
  weekNumber: number
  days: DayData[]
  weekStartDate: Date
  weekContainerId: string
  weekTasks: Task[]
}

export interface CalendarData {
  weeks: WeekData[]
  monthNames: string[]
  weekdayHeaders: string[]
}

interface UseCalendarDataProps {
  year: number
  month: number
  selectedDate: Date
  today: Date
  containerTasks?: Record<string, Task[]>
  dayTasks: Task[]
  weekTasks: Task[]
}

/**
 * 日历数据处理Hook
 * 
 * 职责：
 * - 生成日历网格数据结构
 * - 处理日期相关的状态判断
 * - 管理容器ID生成逻辑
 * - 提供缓存优化
 */
export const useCalendarData = ({
  year,
  month,
  selectedDate,
  today,
  containerTasks,
  dayTasks,
  weekTasks
}: UseCalendarDataProps): CalendarData => {
  // 生成日历网格数据
  const weeks = useMemo(() => {
    const firstDayOfMonth = new Date(year, month, 1)
    const startDate = new Date(firstDayOfMonth)
    
    // 调整到周一开始 (getDay()返回0-6，0是周日)
    const dayOfWeek = (firstDayOfMonth.getDay() + 6) % 7
    startDate.setDate(startDate.getDate() - dayOfWeek)
    
    const weeksData: WeekData[] = []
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
      } else {
        // 后备方案：从weekTasks中过滤
        const filteredWeekTasks = weekTasks.filter(task => 
          !task.parentId && 
          task.plannedYear === weekStartDate.getFullYear() &&
          task.plannedWeek === weekNumber
        )
        weekTasksForWeek = sortTasksByField(filteredWeekTasks, 'createdAt', 'asc')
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
          // 后备方案：从dayTasks中过滤
          const filteredDayTasks = dayTasks.filter(task => 
            !task.parentId && matchesTimeContext(task, currentDateCopy, 'day')
          )
          dayTasksForDate = sortTasksByField(filteredDayTasks, 'createdAt', 'asc')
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
      
      weeksData.push(weekData)
      
      // 如果这一周没有当前月份的日期，且我们已经有了当前月份的日期，就停止
      if (week > 0 && weekData.days.every(day => !day.isCurrentMonth)) {
        break
      }
    }
    
    return weeksData
  }, [year, month, selectedDate, today, containerTasks, dayTasks, weekTasks])

  // 静态数据
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ]

  const weekdayHeaders = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']

  return {
    weeks,
    monthNames,
    weekdayHeaders
  }
}