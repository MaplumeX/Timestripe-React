import { useMemo } from 'react'
import { getWeekNumber } from '../utils/goalTimeUtils'
import { 
  generateCalendarDayContainerId, 
  generateCalendarWeekContainerId 
} from '../utils/crossColumnDrag'

interface TimeSlice {
  id: string
  containerId: string
  date: Date
  label: string
  isToday?: boolean
  isCurrentYear?: boolean
}

interface UseOptimizedTimeSlicesProps {
  currentYear: number
  currentMonth: number
  containerIds: {
    year: string
    month: string
  }
}

/**
 * 优化的 TimeSlices Hook - 预计算和缓存日历网格的所有时间切片
 * 
 * 性能优化特性:
 * 1. 使用 useMemo 缓存计算结果，避免重复计算
 * 2. 预计算所有 day 和 week 容器 (~50个)
 * 3. 统一的容器ID格式，简化识别逻辑
 * 4. 批量日期计算，减少重复操作
 */
export const useOptimizedTimeSlices = ({
  currentYear,
  currentMonth,
  containerIds
}: UseOptimizedTimeSlicesProps) => {
  
  // 主要的 timeSlices 计算 - 完整缓存优化
  const timeSlices = useMemo(() => {
    // 基础固定容器 - 年度和月度目标
    const baseSlices: TimeSlice[] = [
      { 
        id: 'year', 
        containerId: containerIds.year, 
        date: new Date(currentYear, 0, 1), 
        label: '年',
        isCurrentYear: currentYear === new Date().getFullYear()
      },
      { 
        id: 'month', 
        containerId: containerIds.month, 
        date: new Date(currentYear, currentMonth, 1), 
        label: '月' 
      }
    ]
    
    // 性能优化：批量计算当月日历网格的所有日期容器
    const daySlices: TimeSlice[] = []
    const firstDayOfMonth = new Date(currentYear, currentMonth, 1)
    const startDate = new Date(firstDayOfMonth)
    const dayOfWeek = (firstDayOfMonth.getDay() + 6) % 7 // 周一为起始
    startDate.setDate(startDate.getDate() - dayOfWeek)
    
    const today = new Date()
    const todayString = today.toDateString()
    
    // 批量生成42天的日期容器 (6周 × 7天)
    const current = new Date(startDate)
    for (let i = 0; i < 42; i++) {
      const currentDateCopy = new Date(current)
      const dayContainerId = generateCalendarDayContainerId(currentDateCopy)
      const isToday = currentDateCopy.toDateString() === todayString
      
      daySlices.push({
        id: `day-${i}`,
        containerId: dayContainerId,
        date: new Date(currentDateCopy),
        label: `日-${currentDateCopy.getDate()}`,
        isToday
      })
      
      current.setDate(current.getDate() + 1)
    }
    
    // 性能优化：预计算周容器 - 避免重复计算周数
    const weekSlices: TimeSlice[] = []
    const startWeek = getWeekNumber(new Date(currentYear, currentMonth, 1))
    const endWeek = getWeekNumber(new Date(currentYear, currentMonth + 1, 0))
    
    // 处理跨年情况的周数计算
    const weekNumbers: number[] = []
    if (startWeek <= endWeek) {
      for (let week = startWeek; week <= endWeek; week++) {
        weekNumbers.push(week)
      }
    } else {
      // 跨年情况：当年最后几周 + 下年前几周
      const maxWeekInYear = getWeekNumber(new Date(currentYear, 11, 31))
      for (let week = startWeek; week <= maxWeekInYear; week++) {
        weekNumbers.push(week)
      }
      for (let week = 1; week <= endWeek; week++) {
        weekNumbers.push(week)
      }
    }
    
    // 批量生成周容器
    weekNumbers.forEach(weekNumber => {
      const weekContainerId = generateCalendarWeekContainerId(currentYear, weekNumber)
      const weekStartDate = new Date(currentYear, 0, 1 + (weekNumber - 1) * 7)
      
      weekSlices.push({
        id: `week-${weekNumber}`,
        containerId: weekContainerId,
        date: weekStartDate,
        label: `周-${weekNumber}`
      })
    })
    
    return [...baseSlices, ...daySlices, ...weekSlices]
  }, [containerIds, currentYear, currentMonth])

  // 提供快速查找的优化方法
  const findTimeSliceByContainerId = useMemo(() => {
    const containerMap = new Map<string, TimeSlice>()
    timeSlices.forEach(slice => {
      containerMap.set(slice.containerId, slice)
    })
    
    return (containerId: string): TimeSlice | undefined => {
      return containerMap.get(containerId)
    }
  }, [timeSlices])
  
  // 按类型分组的优化访问
  const groupedSlices = useMemo(() => {
    return {
      base: timeSlices.filter(slice => slice.id === 'year' || slice.id === 'month'),
      days: timeSlices.filter(slice => slice.id.startsWith('day-')),
      weeks: timeSlices.filter(slice => slice.id.startsWith('week-')),
      all: timeSlices
    }
  }, [timeSlices])
  
  // 性能统计 - 开发环境下可用
  const performanceInfo = useMemo(() => {
    return {
      totalSlices: timeSlices.length,
      daySlices: groupedSlices.days.length,
      weekSlices: groupedSlices.weeks.length,
      baseSlices: groupedSlices.base.length
    }
  }, [timeSlices.length, groupedSlices])

  return {
    timeSlices,
    findTimeSliceByContainerId,
    groupedSlices,
    performanceInfo
  }
}