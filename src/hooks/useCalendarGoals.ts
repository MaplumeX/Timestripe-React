import { useMemo } from 'react'
import { Goal } from '../types'
import { getWeekNumber, matchesTimeContext } from '../utils/goalTimeUtils'
import { sortGoalsByField } from '../utils/goalSorting'
import { generateCalendarDayContainerId, generateCalendarWeekContainerId } from '../utils/crossColumnDrag'

interface UseCalendarGoalsProps {
  year: number
  month: number
  dayGoals: Goal[]
  weekGoals: Goal[]
  externalContainerGoals?: Record<string, Goal[]>
}

export interface CalendarGoalsResult {
  containerGoals: Record<string, Goal[]>
  dayGoalsMap: Map<string, Goal[]>
  weekGoalsMap: Map<string, Goal[]>
}

/**
 * 日历目标数据处理Hook
 * 
 * 职责：
 * - 处理目标数据分组和过滤
 * - 生成容器目标映射
 * - 提供目标查找优化
 */
export const useCalendarGoals = ({
  year,
  month,
  dayGoals,
  weekGoals,
  externalContainerGoals
}: UseCalendarGoalsProps): CalendarGoalsResult => {
  
  // 生成日目标映射
  const dayGoalsMap = useMemo(() => {
    const map = new Map<string, Goal[]>()
    
    // 计算当月的日期范围
    const firstDayOfMonth = new Date(year, month, 1)
    const startDate = new Date(firstDayOfMonth)
    const dayOfWeek = (firstDayOfMonth.getDay() + 6) % 7
    startDate.setDate(startDate.getDate() - dayOfWeek)
    
    // 生成6周42天的数据
    const current = new Date(startDate)
    for (let i = 0; i < 42; i++) {
      const currentDateCopy = new Date(current)
      const containerId = generateCalendarDayContainerId(currentDateCopy)
      
      const filteredGoals = dayGoals.filter(goal => 
        !goal.parentId && matchesTimeContext(goal, currentDateCopy, 'day')
      )
      
      map.set(containerId, sortGoalsByField(filteredGoals, 'createdAt', 'asc'))
      current.setDate(current.getDate() + 1)
    }
    
    return map
  }, [year, month, dayGoals])

  // 生成周目标映射
  const weekGoalsMap = useMemo(() => {
    const map = new Map<string, Goal[]>()
    
    // 计算当月涉及的周范围
    const firstDayOfMonth = new Date(year, month, 1)
    const lastDayOfMonth = new Date(year, month + 1, 0)
    
    const startWeek = getWeekNumber(firstDayOfMonth)
    const endWeek = getWeekNumber(lastDayOfMonth)
    
    // 处理跨年的周数情况
    const weekNumbers: number[] = []
    if (startWeek <= endWeek) {
      for (let week = startWeek; week <= endWeek; week++) {
        weekNumbers.push(week)
      }
    } else {
      // 跨年情况：先处理年底的周，再处理年初的周
      const maxWeekInYear = getWeekNumber(new Date(year, 11, 31))
      for (let week = startWeek; week <= maxWeekInYear; week++) {
        weekNumbers.push(week)
      }
      for (let week = 1; week <= endWeek; week++) {
        weekNumbers.push(week)
      }
    }
    
    weekNumbers.forEach(weekNumber => {
      const weekContainerId = generateCalendarWeekContainerId(year, weekNumber)
      
      const filteredGoals = weekGoals.filter(goal => 
        !goal.parentId && 
        goal.plannedYear === year &&
        goal.plannedWeek === weekNumber
      )
      
      map.set(weekContainerId, sortGoalsByField(filteredGoals, 'createdAt', 'asc'))
    })
    
    return map
  }, [year, month, weekGoals])

  // 合并外部容器目标和内部处理的目标
  const containerGoals = useMemo(() => {
    const result: Record<string, Goal[]> = {}
    
    // 添加日目标
    dayGoalsMap.forEach((goals, containerId) => {
      result[containerId] = goals
    })
    
    // 添加周目标
    weekGoalsMap.forEach((goals, containerId) => {
      result[containerId] = goals
    })
    
    // 外部容器目标优先级更高（覆盖内部处理结果）
    if (externalContainerGoals) {
      Object.keys(externalContainerGoals).forEach(containerId => {
        result[containerId] = externalContainerGoals[containerId]
      })
    }
    
    return result
  }, [dayGoalsMap, weekGoalsMap, externalContainerGoals])

  return {
    containerGoals,
    dayGoalsMap,
    weekGoalsMap
  }
}
