import { TIME_NAVIGATION } from '../constants/viewConstants'
import { toDateKey } from './dateKey'

// 时间导航边界检查工具函数
export const isDateAtMinBoundary = (date: Date): boolean => {
  return date <= TIME_NAVIGATION.MIN_DATE
}

export const isDateAtMaxBoundary = (date: Date): boolean => {
  return date >= TIME_NAVIGATION.MAX_DATE
}

export const isYearAtMinBoundary = (year: number): boolean => {
  return year <= TIME_NAVIGATION.MIN_YEAR
}

export const isYearAtMaxBoundary = (year: number): boolean => {
  return year >= TIME_NAVIGATION.MAX_YEAR
}

// 安全的日期操作函数，带边界检查
export const addDaysWithBoundary = (date: Date, days: number): Date => {
  const newDate = new Date(date)
  newDate.setDate(date.getDate() + days)
  
  if (newDate.getFullYear() < TIME_NAVIGATION.MIN_YEAR) {
    return TIME_NAVIGATION.MIN_DATE
  }
  if (newDate.getFullYear() > TIME_NAVIGATION.MAX_YEAR) {
    return TIME_NAVIGATION.MAX_DATE
  }
  
  return newDate
}

export const addMonthsWithBoundary = (date: Date, months: number): Date => {
  const newDate = new Date(date)
  newDate.setMonth(date.getMonth() + months, 1)
  
  if (newDate.getFullYear() < TIME_NAVIGATION.MIN_YEAR) {
    return new Date(TIME_NAVIGATION.MIN_YEAR, 0, 1)
  }
  if (newDate.getFullYear() > TIME_NAVIGATION.MAX_YEAR) {
    return new Date(TIME_NAVIGATION.MAX_YEAR, 11, 31)
  }
  
  return newDate
}

export const addYearsWithBoundary = (year: number, years: number): Date => {
  const newYear = year + years
  
  if (newYear < TIME_NAVIGATION.MIN_YEAR) {
    return new Date(TIME_NAVIGATION.MIN_YEAR, 0, 1)
  }
  if (newYear > TIME_NAVIGATION.MAX_YEAR) {
    return new Date(TIME_NAVIGATION.MAX_YEAR, 11, 31)
  }
  
  return new Date(newYear, 0, 1)
}

// 今天按钮禁用状态检查
export const isTodayDisabled = (currentDate: Date, granularity: 'day' | 'week' | 'month' | 'year'): boolean => {
  const today = new Date()
  
  switch (granularity) {
    case 'day':
      return currentDate.toDateString() === today.toDateString()
    
    case 'week':
      // 使用周开始日期进行比较  
      const getWeekStart = (date: Date) => {
        const weekStart = new Date(date)
        const dayOfWeek = date.getDay()
        const mondayOffset = dayOfWeek === 0 ? -6 : -(dayOfWeek - 1)
        weekStart.setDate(date.getDate() + mondayOffset)
        weekStart.setHours(0, 0, 0, 0)
        return weekStart
      }
      
      const currentWeekStart = getWeekStart(currentDate)
      const todayWeekStart = getWeekStart(today)
      return currentWeekStart.getTime() === todayWeekStart.getTime()
    
    case 'month':
      return currentDate.getFullYear() === today.getFullYear() && 
             currentDate.getMonth() === today.getMonth()
    
    case 'year':
      return currentDate.getFullYear() === today.getFullYear()
    
    default:
      return false
  }
}

// 容器ID生成辅助函数
export const generateTimeSliceContainerId = (
  prefix: string, 
  date: Date, 
  format?: 'date' | 'week' | 'month' | 'year'
): string => {
  switch (format) {
    case 'date':
      return `${prefix}-${toDateKey(date)}`
    
    case 'week':
      // 需要导入getWeekNumber工具函数
      const year = date.getFullYear()
      const weekNumber = getWeekNumberFromDate(date)
      return `${prefix}-${year}-${weekNumber}`
    
    case 'month':
      return `${prefix}-${date.getFullYear()}-${date.getMonth() + 1}`
    
    case 'year':
      return `${prefix}-${date.getFullYear()}`
    
    default:
      return `${prefix}-${date.getTime()}`
  }
}

// 简化的周数计算（避免依赖其他工具）
function getWeekNumberFromDate(date: Date): number {
  const firstDayOfYear = new Date(date.getFullYear(), 0, 1)
  const pastDaysOfYear = (date.getTime() - firstDayOfYear.getTime()) / 86400000
  return Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7)
}
