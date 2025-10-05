import { getWeekNumber, isSameDay } from './goalTimeUtils'

/**
 * 纯函数工具库 - 日历数据处理
 * 
 * 职责：
 * - 提供可复用的日历计算函数
 * - 保持函数纯粹性，便于测试
 * - 独立于React组件的业务逻辑
 */

export interface DateInfo {
  date: Date
  isCurrentMonth: boolean
  isToday: boolean
  isSelected: boolean
}

/**
 * 生成日历月份的起始日期
 * @param year 年份
 * @param month 月份 (0-11)
 * @returns 日历显示的起始日期（周一）
 */
export const getCalendarStartDate = (year: number, month: number): Date => {
  const firstDayOfMonth = new Date(year, month, 1)
  const startDate = new Date(firstDayOfMonth)
  
  // 调整到周一开始 (getDay()返回0-6，0是周日)
  const dayOfWeek = (firstDayOfMonth.getDay() + 6) % 7
  startDate.setDate(startDate.getDate() - dayOfWeek)
  
  return startDate
}

/**
 * 生成日历网格的所有日期
 * @param year 年份
 * @param month 月份 (0-11)
 * @param maxWeeks 最大周数，默认6周
 * @returns 日期数组
 */
export const generateCalendarDates = (
  year: number, 
  month: number, 
  maxWeeks: number = 6
): Date[] => {
  const startDate = getCalendarStartDate(year, month)
  const dates: Date[] = []
  const current = new Date(startDate)
  
  for (let i = 0; i < maxWeeks * 7; i++) {
    dates.push(new Date(current))
    current.setDate(current.getDate() + 1)
    
    // 优化：如果已经完全超出当前月份，可以提前结束
    if (i >= 14 && current.getMonth() !== month && current > new Date(year, month + 1, 0)) {
      break
    }
  }
  
  return dates
}

/**
 * 获取日期的基本信息
 * @param date 要检查的日期
 * @param currentMonth 当前显示的月份 (0-11)
 * @param today 今天的日期
 * @param selectedDate 选中的日期
 * @returns 日期信息对象
 */
export const getDateInfo = (
  date: Date,
  currentMonth: number,
  today: Date,
  selectedDate: Date
): DateInfo => {
  return {
    date: new Date(date),
    isCurrentMonth: date.getMonth() === currentMonth,
    isToday: isSameDay(date, today),
    isSelected: isSameDay(date, selectedDate)
  }
}

/**
 * 生成容器ID
 * @param date 日期
 * @param type 类型：'day' | 'week'
 * @returns 容器ID字符串
 */
export const generateContainerId = (date: Date, type: 'day' | 'week'): string => {
  if (type === 'day') {
    return `day-${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
  } else {
    const weekNumber = getWeekNumber(date)
    return `week-${date.getFullYear()}-${weekNumber}`
  }
}

/**
 * 将日期数组按周分组
 * @param dates 日期数组
 * @returns 按周分组的日期数组
 */
export const groupDatesByWeek = (dates: Date[]): Date[][] => {
  const weeks: Date[][] = []
  
  for (let i = 0; i < dates.length; i += 7) {
    const week = dates.slice(i, i + 7)
    if (week.length === 7) {
      weeks.push(week)
    }
  }
  
  return weeks
}

/**
 * 计算周的目标统计信息
 * @param goals 目标数组
 * @returns 目标统计对象
 */
export const calculateWeekGoalStats = (goals: any[]): {
  total: number
  completed: number
  progressPercentage: number
} => {
  const total = goals.length
  const completed = goals.filter(goal => goal.completed).length
  const progressPercentage = total > 0 ? Math.round((completed / total) * 100) : 0
  
  return {
    total,
    completed,
    progressPercentage
  }
}

/**
 * 检查是否需要停止生成更多周数据
 * @param weekDates 当周的日期数组
 * @param currentMonth 当前月份 (0-11)
 * @param weekIndex 当前周索引
 * @returns 是否应该停止
 */
export const shouldStopGeneratingWeeks = (
  weekDates: Date[],
  currentMonth: number,
  weekIndex: number
): boolean => {
  // 至少生成一周
  if (weekIndex === 0) return false
  
  // 如果这一周完全没有当前月份的日期，就停止
  return weekDates.every(date => date.getMonth() !== currentMonth)
}

/**
 * 获取月份名称数组
 * @param locale 地区代码，默认为英文
 * @returns 月份名称数组
 */
export const getMonthNames = (locale: string = 'en'): string[] => {
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ]
  
  // 如果需要支持中文或其他语言，可以在这里扩展
  if (locale === 'zh') {
    return ['一月', '二月', '三月', '四月', '五月', '六月',
            '七月', '八月', '九月', '十月', '十一月', '十二月']
  }
  
  return monthNames
}

/**
 * 获取星期头部标签
 * @param locale 地区代码，默认为英文
 * @returns 星期标签数组
 */
export const getWeekdayHeaders = (locale: string = 'en'): string[] => {
  const weekdayHeaders = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']
  
  if (locale === 'zh') {
    return ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
  }
  
  return weekdayHeaders
}