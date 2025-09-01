import { useState, useCallback } from 'react'

export type TimeUnit = 'day' | 'week' | 'month' | 'year'

export interface TimeNavigationConfig {
  timeUnit: TimeUnit
  initialDate?: Date
  positionOffset?: number // 用于将当前时间定位到第几列（如DaysView中today在第二列）
}

export interface TimeNavigationResult {
  currentDate: Date
  goToPrev: () => void
  goToNext: () => void
  goToToday: () => void
  isPrevDisabled: boolean
  isNextDisabled: boolean
  isTodayDisabled: boolean
}

// 年份边界常量
const MIN_YEAR = 2020
const MAX_YEAR = 2050

/**
 * 通用时间导航Hook
 * 
 * 统一管理所有时间视图的导航逻辑，包括：
 * - 前进/后退导航
 * - 回到今天功能  
 * - 边界检查和年份限制
 * - 跨年份处理
 * 
 * @param config 时间导航配置
 * @returns 时间导航相关的状态和方法
 */
export const useTimeNavigation = (config: TimeNavigationConfig): TimeNavigationResult => {
  const { timeUnit, initialDate, positionOffset = 0 } = config
  
  // 计算初始日期
  const getInitialDate = (): Date => {
    if (initialDate) return initialDate
    
    const today = new Date()
    const result = new Date(today)
    
    // 根据positionOffset调整初始位置
    switch (timeUnit) {
      case 'day':
        result.setDate(today.getDate() + positionOffset)
        break
      case 'week':
        result.setDate(today.getDate() + (positionOffset * 7))
        break  
      case 'month':
        result.setMonth(today.getMonth() + positionOffset)
        break
      case 'year':
        result.setFullYear(today.getFullYear() + positionOffset)
        break
    }
    
    return result
  }
  
  const [currentDate, setCurrentDate] = useState(getInitialDate)
  
  // 获取周开始日期（周一）
  const getWeekStart = (date: Date): Date => {
    const weekStart = new Date(date)
    const dayOfWeek = date.getDay()
    const mondayOffset = dayOfWeek === 0 ? -6 : -(dayOfWeek - 1)
    weekStart.setDate(date.getDate() + mondayOffset)
    weekStart.setHours(0, 0, 0, 0)
    return weekStart
  }
  
  // 边界检查函数
  const isWithinBounds = (date: Date): boolean => {
    const year = date.getFullYear()
    return year >= MIN_YEAR && year <= MAX_YEAR
  }
  
  // 前进导航
  const goToPrev = useCallback(() => {
    setCurrentDate(prevDate => {
      const newDate = new Date(prevDate)
      
      switch (timeUnit) {
        case 'day':
          newDate.setDate(prevDate.getDate() - 1)
          break
        case 'week':
          const currentWeekStart = getWeekStart(prevDate)
          const prevWeekStart = new Date(currentWeekStart)
          prevWeekStart.setDate(currentWeekStart.getDate() - 7)
          return isWithinBounds(prevWeekStart) ? prevWeekStart : new Date(MIN_YEAR, 0, 1)
        case 'month':
          newDate.setMonth(prevDate.getMonth() - 1, 1)
          break
        case 'year':
          newDate.setFullYear(prevDate.getFullYear() - 1, 0, 1)
          break
      }
      
      return isWithinBounds(newDate) ? newDate : new Date(MIN_YEAR, 0, 1)
    })
  }, [timeUnit])
  
  // 后退导航
  const goToNext = useCallback(() => {
    setCurrentDate(prevDate => {
      const newDate = new Date(prevDate)
      
      switch (timeUnit) {
        case 'day':
          newDate.setDate(prevDate.getDate() + 1)
          break
        case 'week':
          const currentWeekStart = getWeekStart(prevDate)
          const nextWeekStart = new Date(currentWeekStart)
          nextWeekStart.setDate(currentWeekStart.getDate() + 7)
          return isWithinBounds(nextWeekStart) ? nextWeekStart : new Date(MAX_YEAR, 11, 31)
        case 'month':
          newDate.setMonth(prevDate.getMonth() + 1, 1)
          break
        case 'year':
          newDate.setFullYear(prevDate.getFullYear() + 1, 0, 1)
          break
      }
      
      return isWithinBounds(newDate) ? newDate : new Date(MAX_YEAR, 11, 31)
    })
  }, [timeUnit])
  
  // 回到今天
  const goToToday = useCallback(() => {
    setCurrentDate(getInitialDate())
  }, [timeUnit, positionOffset])
  
  // 边界状态检查
  const isPrevDisabled = currentDate <= new Date(MIN_YEAR, 0, 1)
  const isNextDisabled = currentDate >= new Date(MAX_YEAR, 11, 31)
  
  // 今天按钮禁用状态检查
  const isTodayDisabled = (() => {
    const today = new Date()
    const targetDate = getInitialDate()
    
    // 标准化时间比较（忽略时分秒）
    const normalizeDate = (date: Date) => {
      const normalized = new Date(date)
      normalized.setHours(0, 0, 0, 0)
      return normalized
    }
    
    const currentNormalized = normalizeDate(currentDate)
    const targetNormalized = normalizeDate(targetDate)
    
    return currentNormalized.getTime() === targetNormalized.getTime()
  })()
  
  return {
    currentDate,
    goToPrev,
    goToNext, 
    goToToday,
    isPrevDisabled,
    isNextDisabled,
    isTodayDisabled
  }
}