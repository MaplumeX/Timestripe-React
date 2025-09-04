import { useMemo } from 'react'
import { Task } from '../types'
import { getWeekNumber, matchesTimeContext } from '../utils/taskTimeUtils'
import { sortTasksByField } from '../utils/taskSorting'

interface UseCalendarTasksProps {
  year: number
  month: number
  dayTasks: Task[]
  weekTasks: Task[]
  externalContainerTasks?: Record<string, Task[]>
}

export interface CalendarTasksResult {
  containerTasks: Record<string, Task[]>
  dayTasksMap: Map<string, Task[]>
  weekTasksMap: Map<string, Task[]>
}

/**
 * 日历任务数据处理Hook
 * 
 * 职责：
 * - 处理任务数据分组和过滤
 * - 生成容器任务映射
 * - 提供任务查找优化
 */
export const useCalendarTasks = ({
  year,
  month,
  dayTasks,
  weekTasks,
  externalContainerTasks
}: UseCalendarTasksProps): CalendarTasksResult => {
  
  // 生成日任务映射
  const dayTasksMap = useMemo(() => {
    const map = new Map<string, Task[]>()
    
    // 计算当月的日期范围
    const firstDayOfMonth = new Date(year, month, 1)
    const startDate = new Date(firstDayOfMonth)
    const dayOfWeek = (firstDayOfMonth.getDay() + 6) % 7
    startDate.setDate(startDate.getDate() - dayOfWeek)
    
    // 生成6周42天的数据
    const current = new Date(startDate)
    for (let i = 0; i < 42; i++) {
      const currentDateCopy = new Date(current)
      const containerId = `day-${currentDateCopy.getFullYear()}-${currentDateCopy.getMonth()}-${currentDateCopy.getDate()}`
      
      const filteredTasks = dayTasks.filter(task => 
        !task.parentId && matchesTimeContext(task, currentDateCopy, 'day')
      )
      
      map.set(containerId, sortTasksByField(filteredTasks, 'createdAt', 'asc'))
      current.setDate(current.getDate() + 1)
    }
    
    return map
  }, [year, month, dayTasks])

  // 生成周任务映射
  const weekTasksMap = useMemo(() => {
    const map = new Map<string, Task[]>()
    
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
      const weekContainerId = `week-${year}-${weekNumber}`
      
      const filteredTasks = weekTasks.filter(task => 
        !task.parentId && 
        task.plannedYear === year &&
        task.plannedWeek === weekNumber
      )
      
      map.set(weekContainerId, sortTasksByField(filteredTasks, 'createdAt', 'asc'))
    })
    
    return map
  }, [year, month, weekTasks])

  // 合并外部容器任务和内部处理的任务
  const containerTasks = useMemo(() => {
    const result: Record<string, Task[]> = {}
    
    // 添加日任务
    dayTasksMap.forEach((tasks, containerId) => {
      result[containerId] = tasks
    })
    
    // 添加周任务
    weekTasksMap.forEach((tasks, containerId) => {
      result[containerId] = tasks
    })
    
    // 外部容器任务优先级更高（覆盖内部处理结果）
    if (externalContainerTasks) {
      Object.keys(externalContainerTasks).forEach(containerId => {
        result[containerId] = externalContainerTasks[containerId]
      })
    }
    
    return result
  }, [dayTasksMap, weekTasksMap, externalContainerTasks])

  return {
    containerTasks,
    dayTasksMap,
    weekTasksMap
  }
}