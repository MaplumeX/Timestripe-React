import { Goal } from '../types'
import { getGoalPrecision, getWeekNumber } from './goalTimeUtils'
import { formatMonth } from './dateUtils'
import { DateDisplayMode } from '../contexts/SettingsContext'

/**
 * 生成智能时间范围显示文本
 * 根据目标的时间精度显示相应的时间范围格式
 */
export const generateTimeRangeDisplay = (goal: Goal, dateDisplayMode: DateDisplayMode = 'chinese'): string => {
  if (!goal) return ''

  const precision = getGoalPrecision(goal)
  const now = new Date()
  
  switch (precision) {
    case 'day':
      return formatDayDisplay(goal, now, dateDisplayMode)
      
    case 'week':
      return formatWeekDisplay(goal, now, dateDisplayMode)
      
    case 'month':
      return formatMonthDisplay(goal, now, dateDisplayMode)
      
    case 'year':
      return formatYearDisplay(goal, now, dateDisplayMode)
      
    default:
      // 备用：显示创建日期
      const date = goal.createdAt ? new Date(goal.createdAt) : new Date()
      return formatDateFallback(date, dateDisplayMode)
  }
}

/**
 * 格式化日期显示
 */
const formatDayDisplay = (goal: Goal, now: Date, dateDisplayMode: DateDisplayMode): string => {
  if (!goal.plannedDay) {
    return fallbackDateDisplay(goal, dateDisplayMode)
  }

  const goalDate = new Date(goal.plannedDay)
  
  if (dateDisplayMode === 'chinese') {
    return goalDate.toLocaleDateString('zh-CN', { 
      month: 'long', 
      day: 'numeric'
    })
  } else {
    return goalDate.toLocaleDateString('en-US', { 
      month: 'long', 
      day: 'numeric'
    })
  }
}

/**
 * 格式化周显示
 */
const formatWeekDisplay = (goal: Goal, now: Date, dateDisplayMode: DateDisplayMode): string => {
  if (!goal.plannedWeek || !goal.plannedYear) {
    return fallbackDateDisplay(goal, dateDisplayMode)
  }

  // 直接显示周格式，如 "W38"
  return `W${goal.plannedWeek}`
}

/**
 * 格式化月份显示
 */
const formatMonthDisplay = (goal: Goal, now: Date, dateDisplayMode: DateDisplayMode): string => {
  if (!goal.plannedMonth || !goal.plannedYear) {
    return fallbackDateDisplay(goal, dateDisplayMode)
  }

  // 创建一个日期对象来格式化月份
  const date = new Date(goal.plannedYear, goal.plannedMonth - 1, 1)
  const monthName = formatMonth(date, dateDisplayMode)
  
  // 根据显示模式返回月份名称
  return monthName
}

/**
 * 格式化年份显示
 */
const formatYearDisplay = (goal: Goal, now: Date, dateDisplayMode: DateDisplayMode): string => {
  if (!goal.plannedYear) {
    return fallbackDateDisplay(goal, dateDisplayMode)
  }

  // 根据显示模式决定年份格式
  if (dateDisplayMode === 'chinese') {
    return `${goal.plannedYear}年`
  } else {
    return goal.plannedYear.toString()
  }
}

/**
 * 备用日期显示（当时间字段缺失时）
 */
const fallbackDateDisplay = (goal: Goal, dateDisplayMode: DateDisplayMode): string => {
  const date = goal.createdAt ? new Date(goal.createdAt) : new Date()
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
export const generateShortTimeRangeDisplay = (goal: Goal, dateDisplayMode: DateDisplayMode = 'chinese'): string => {
  if (!goal) return ''

  const precision = getGoalPrecision(goal)
  
  switch (precision) {
    case 'day':
      if (goal.plannedDay) {
        const goalDate = new Date(goal.plannedDay)
        if (dateDisplayMode === 'chinese') {
          return goalDate.toLocaleDateString('zh-CN', { 
            month: 'short', 
            day: 'numeric'
          })
        } else {
          return goalDate.toLocaleDateString('en-US', { 
            month: 'short', 
            day: 'numeric'
          })
        }
      }
      break
      
    case 'week':
      if (goal.plannedWeek && goal.plannedYear) {
        return `W${goal.plannedWeek}`
      }
      break
      
    case 'month':
      if (goal.plannedMonth && goal.plannedYear) {
        const date = new Date(goal.plannedYear, goal.plannedMonth - 1, 1)
        if (dateDisplayMode === 'chinese') {
          return date.toLocaleDateString('zh-CN', { month: 'short' })
        } else {
          return date.toLocaleDateString('en-US', { month: 'short' })
        }
      }
      break
      
    case 'year':
      if (goal.plannedYear) {
        if (dateDisplayMode === 'chinese') {
          return `${goal.plannedYear}年`
        } else {
          return goal.plannedYear.toString()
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
export const getTimeRangeTheme = (goal: Goal): 'day' | 'week' | 'month' | 'year' => {
  const precision = getGoalPrecision(goal)
  return precision
}