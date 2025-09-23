import { Task } from '../types'
import { getTaskPrecision, getWeekNumber } from './taskTimeUtils'
import { formatMonth } from './dateUtils'
import { DateDisplayMode } from '../contexts/SettingsContext'

/**
 * 生成智能时间范围显示文本
 * 根据任务的时间精度显示相应的时间范围格式
 */
export const generateTimeRangeDisplay = (task: Task, dateDisplayMode: DateDisplayMode = 'chinese'): string => {
  if (!task) return ''

  const precision = getTaskPrecision(task)
  const now = new Date()
  
  switch (precision) {
    case 'day':
      return formatDayDisplay(task, now, dateDisplayMode)
      
    case 'week':
      return formatWeekDisplay(task, now, dateDisplayMode)
      
    case 'month':
      return formatMonthDisplay(task, now, dateDisplayMode)
      
    case 'year':
      return formatYearDisplay(task, now, dateDisplayMode)
      
    default:
      // 备用：显示创建日期
      const date = task.createdAt ? new Date(task.createdAt) : new Date()
      return formatDateFallback(date, dateDisplayMode)
  }
}

/**
 * 格式化日期显示
 */
const formatDayDisplay = (task: Task, now: Date, dateDisplayMode: DateDisplayMode): string => {
  if (!task.plannedDay) {
    return fallbackDateDisplay(task, dateDisplayMode)
  }

  const taskDate = new Date(task.plannedDay)
  
  if (dateDisplayMode === 'chinese') {
    return taskDate.toLocaleDateString('zh-CN', { 
      month: 'long', 
      day: 'numeric'
    })
  } else {
    return taskDate.toLocaleDateString('en-US', { 
      month: 'long', 
      day: 'numeric'
    })
  }
}

/**
 * 格式化周显示
 */
const formatWeekDisplay = (task: Task, now: Date, dateDisplayMode: DateDisplayMode): string => {
  if (!task.plannedWeek || !task.plannedYear) {
    return fallbackDateDisplay(task, dateDisplayMode)
  }

  // 直接显示周格式，如 "W38"
  return `W${task.plannedWeek}`
}

/**
 * 格式化月份显示
 */
const formatMonthDisplay = (task: Task, now: Date, dateDisplayMode: DateDisplayMode): string => {
  if (!task.plannedMonth || !task.plannedYear) {
    return fallbackDateDisplay(task, dateDisplayMode)
  }

  // 创建一个日期对象来格式化月份
  const date = new Date(task.plannedYear, task.plannedMonth - 1, 1)
  const monthName = formatMonth(date, dateDisplayMode)
  
  // 根据显示模式返回月份名称
  return monthName
}

/**
 * 格式化年份显示
 */
const formatYearDisplay = (task: Task, now: Date, dateDisplayMode: DateDisplayMode): string => {
  if (!task.plannedYear) {
    return fallbackDateDisplay(task, dateDisplayMode)
  }

  // 根据显示模式决定年份格式
  if (dateDisplayMode === 'chinese') {
    return `${task.plannedYear}年`
  } else {
    return task.plannedYear.toString()
  }
}

/**
 * 备用日期显示（当时间字段缺失时）
 */
const fallbackDateDisplay = (task: Task, dateDisplayMode: DateDisplayMode): string => {
  const date = task.createdAt ? new Date(task.createdAt) : new Date()
  return formatDateFallback(date, dateDisplayMode)
}

/**
 * 格式化日期的备用函数
 */
const formatDateFallback = (date: Date, dateDisplayMode: DateDisplayMode): string => {
  if (dateDisplayMode === 'chinese') {
    return date.toLocaleDateString('zh-CN', { 
      month: 'long', 
      day: 'numeric'
    })
  } else {
    return date.toLocaleDateString('en-US', { 
      month: 'long', 
      day: 'numeric'
    })
  }
}

/**
 * 生成简短的时间范围显示（用于较小的空间）
 */
export const generateShortTimeRangeDisplay = (task: Task, dateDisplayMode: DateDisplayMode = 'chinese'): string => {
  if (!task) return ''

  const precision = getTaskPrecision(task)
  
  switch (precision) {
    case 'day':
      if (task.plannedDay) {
        const taskDate = new Date(task.plannedDay)
        if (dateDisplayMode === 'chinese') {
          return taskDate.toLocaleDateString('zh-CN', { 
            month: 'short', 
            day: 'numeric'
          })
        } else {
          return taskDate.toLocaleDateString('en-US', { 
            month: 'short', 
            day: 'numeric'
          })
        }
      }
      break
      
    case 'week':
      if (task.plannedWeek && task.plannedYear) {
        return `W${task.plannedWeek}`
      }
      break
      
    case 'month':
      if (task.plannedMonth && task.plannedYear) {
        const date = new Date(task.plannedYear, task.plannedMonth - 1, 1)
        if (dateDisplayMode === 'chinese') {
          return date.toLocaleDateString('zh-CN', { month: 'short' })
        } else {
          return date.toLocaleDateString('en-US', { month: 'short' })
        }
      }
      break
      
    case 'year':
      if (task.plannedYear) {
        if (dateDisplayMode === 'chinese') {
          return `${task.plannedYear}年`
        } else {
          return task.plannedYear.toString()
        }
      }
      break
  }
  
  return ''
}

/**
 * 获取时间范围的颜色主题
 * 用于UI组件的颜色区分
 */
export const getTimeRangeTheme = (task: Task): 'day' | 'week' | 'month' | 'year' => {
  const precision = getTaskPrecision(task)
  return precision
}