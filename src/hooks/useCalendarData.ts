import { useMemo } from 'react'
import { Goal } from '../types'
import { getWeekNumber, isSameDay, matchesTimeContext } from '../utils/goalTimeUtils'
import { sortGoalsByField } from '../utils/goalSorting'
import { generateCalendarDayContainerId, generateCalendarWeekContainerId } from '../utils/crossColumnDrag'

export interface DayData {
  date: Date
  isCurrentMonth: boolean
  isToday: boolean
  isSelected: boolean
  containerId: string
  goals: Goal[]
}

export interface WeekData {
  weekNumber: number
  days: DayData[]
  weekStartDate: Date
  weekContainerId: string
  weekGoals: Goal[]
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
  containerGoals?: Record<string, Goal[]>
  dayGoals: Goal[]
  weekGoals: Goal[]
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
  containerGoals,
  dayGoals,
  weekGoals
}: UseCalendarDataProps): CalendarData => {
  // 生成日历网格数据
  const weeks = useMemo(() => {
    const firstDayOfMonth = new Date(year, month, 1)
    const lastDayOfMonth = new Date(year, month + 1, 0) // 当月最后一天
    const startDate = new Date(firstDayOfMonth)
    
    // 调整到周一开始 (getDay()返回0-6，0是周日)
    const dayOfWeek = (firstDayOfMonth.getDay() + 6) % 7
    startDate.setDate(startDate.getDate() - dayOfWeek)
    
    const weeksData: WeekData[] = []
    const current = new Date(startDate)
    let hasCurrentMonthData = false // 跟踪是否已经包含了当前月份的数据
    
    // 动态生成周数据，最多6周
    for (let week = 0; week < 6; week++) {
      const weekStartDate = new Date(current)
      const weekNumber = getWeekNumber(current)
      const weekContainerId = generateCalendarWeekContainerId(weekStartDate.getFullYear(), weekNumber)
      
      // 获取当周的目标数据
      let weekGoalsForWeek: Goal[] = []
      if (containerGoals && containerGoals[weekContainerId]) {
        weekGoalsForWeek = containerGoals[weekContainerId]
      } else {
        // 后备方案：从weekGoals中过滤
        const filteredWeekGoals = weekGoals.filter(goal => 
          !goal.parentId && 
          goal.plannedYear === weekStartDate.getFullYear() &&
          goal.plannedWeek === weekNumber
        )
        weekGoalsForWeek = sortGoalsByField(filteredWeekGoals, 'createdAt', 'asc')
      }
      
      const weekData: WeekData = {
        weekNumber,
        days: [],
        weekStartDate,
        weekContainerId,
        weekGoals: weekGoalsForWeek
      }
      
      // 生成1周7天的数据
      for (let day = 0; day < 7; day++) {
        const isCurrentMonth = current.getMonth() === month
        const isToday = isSameDay(current, today)
        const isSelected = isSameDay(current, selectedDate)
        const currentDateCopy = new Date(current)
        
        // 如果这一天属于当前月份，标记我们已经有了当前月份的数据
        if (isCurrentMonth) {
          hasCurrentMonthData = true
        }
        
        // 生成容器ID
        const containerId = generateCalendarDayContainerId(currentDateCopy)
        
        // 获取当天的目标数据
        let dayGoalsForDate: Goal[] = []
        if (containerGoals && containerGoals[containerId]) {
          dayGoalsForDate = containerGoals[containerId]
        } else {
          // 后备方案：从dayGoals中过滤
          const filteredDayGoals = dayGoals.filter(goal => 
            !goal.parentId && matchesTimeContext(goal, currentDateCopy, 'day')
          )
          dayGoalsForDate = sortGoalsByField(filteredDayGoals, 'createdAt', 'asc')
        }
        
        weekData.days.push({
          date: currentDateCopy,
          isCurrentMonth,
          isToday,
          isSelected,
          containerId,
          goals: dayGoalsForDate
        })
        
        current.setDate(current.getDate() + 1)
      }
      
      weeksData.push(weekData)
      
      // 智能停止条件：
      // 1. 必须至少生成4周（保证最小行数）
      // 2. 已经包含了当前月份的数据
      // 3. 当前周的所有7天都不属于当前月份（完全在下个月）
      // 4. 或者已经覆盖了当月最后一天之后的完整一周
      if (week >= 3 && hasCurrentMonthData) {
        const allDaysAreNextMonth = weekData.days.every(day => !day.isCurrentMonth)
        const weekContainsLastDayOfMonth = weekData.days.some(day => 
          day.date.getTime() === lastDayOfMonth.getTime()
        )
        const weekIsAfterLastDay = weekData.days.every(day => 
          day.date > lastDayOfMonth
        )
        
        // 如果这一周完全在下个月，或者已经完全覆盖了当前月，则停止
        if (allDaysAreNextMonth || (weekContainsLastDayOfMonth && week >= 4) || weekIsAfterLastDay) {
          break
        }
      }
    }
    
    return weeksData
  }, [year, month, selectedDate, today, containerGoals, dayGoals, weekGoals])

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
