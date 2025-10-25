import { Goal } from '../types'
import { getWeekNumber } from './goalTimeUtils'
import { toDateKey } from './dateKey'

/**
 * 单View跨栏拖拽工具函数
 * 支持在同一视图内的不同时间段之间移动目标
 */

// 单View容器标识格式
export const SINGLE_VIEW_CONTAINER_PREFIXES = {
  // DaysView: 5个日列 + 1个周列
  day: 'single-day-',
  weekInDays: 'single-week-in-days-',
  
  // WeeksView: 5个周列 + 1个月列  
  week: 'single-week-',
  monthInWeeks: 'single-month-in-weeks-',
  
  // MonthsView: 5个月列 + 1个年列
  month: 'single-month-',
  yearInMonths: 'single-year-in-months-',
  
  // YearsView: 5个年列
  year: 'single-year-'
} as const

export type SingleViewHorizonType = keyof typeof SINGLE_VIEW_CONTAINER_PREFIXES

/**
 * 生成DaysView的容器ID
 */
export function generateDaysViewContainerIds(allDays: Date[]) {
  const containers: Record<string, Date> = {}
  
  // 为每个日期生成容器ID
  allDays.forEach((date, _index) => {
    const dateStr = toDateKey(date)
    containers[`${SINGLE_VIEW_CONTAINER_PREFIXES.day}${dateStr}`] = date
  })
  
  // 为周列生成容器ID（使用第二天作为参考日期）
  if (allDays.length > 1) {
    const referenceDay = allDays[1]
    const year = referenceDay.getFullYear()
    const weekNumber = getWeekNumber(referenceDay)
    containers[`${SINGLE_VIEW_CONTAINER_PREFIXES.weekInDays}${year}-${weekNumber}`] = referenceDay
  }
  
  return containers
}

/**
 * 生成WeeksView的容器ID
 */
export function generateWeeksViewContainerIds(allWeeks: { weekNumber: number; year: number }[]) {
  const containers: Record<string, { weekNumber: number; year: number }> = {}
  
  // 为每个周生成容器ID
  allWeeks.forEach((weekData) => {
    containers[`${SINGLE_VIEW_CONTAINER_PREFIXES.week}${weekData.year}-${weekData.weekNumber}`] = weekData
  })
  
  // 为月列生成容器ID（使用第二周作为参考）
  if (allWeeks.length > 1) {
    const referenceWeek = allWeeks[1]
    // 从周数据计算月份 - 使用周的开始日期
    const firstDayOfYear = new Date(referenceWeek.year, 0, 1)
    const firstDayOfWeek = firstDayOfYear.getDay()
    const mondayOffset = firstDayOfWeek === 0 ? -6 : -(firstDayOfWeek - 1)
    const firstMonday = new Date(firstDayOfYear)
    firstMonday.setDate(firstDayOfYear.getDate() + mondayOffset)
    
    const weekStart = new Date(firstMonday)
    weekStart.setDate(firstMonday.getDate() + (referenceWeek.weekNumber - 1) * 7)
    
    const month = weekStart.getMonth() + 1
    containers[`${SINGLE_VIEW_CONTAINER_PREFIXES.monthInWeeks}${referenceWeek.year}-${month}`] = referenceWeek
  }
  
  return containers
}

/**
 * 生成MonthsView的容器ID
 */
export function generateMonthsViewContainerIds(allMonths: { monthIndex: number; year: number }[]) {
  const containers: Record<string, { monthIndex: number; year: number }> = {}
  
  // 为每个月生成容器ID
  allMonths.forEach((monthData) => {
    const month = monthData.monthIndex + 1 // 转换为1-12
    containers[`${SINGLE_VIEW_CONTAINER_PREFIXES.month}${monthData.year}-${month}`] = monthData
  })
  
  // 为年列生成容器ID（使用第二月作为参考）
  if (allMonths.length > 1) {
    const referenceMonth = allMonths[1]
    containers[`${SINGLE_VIEW_CONTAINER_PREFIXES.yearInMonths}${referenceMonth.year}`] = referenceMonth
  }
  
  return containers
}

/**
 * 生成YearsView的容器ID
 */
export function generateYearsViewContainerIds(allYears: number[]) {
  const containers: Record<string, number> = {}
  
  // 为每个年份生成容器ID
  allYears.forEach((year) => {
    containers[`${SINGLE_VIEW_CONTAINER_PREFIXES.year}${year}`] = year
  })
  
  return containers
}

/**
 * 从容器ID解析单View时间维度类型
 */
export function getSingleViewHorizonFromContainerId(containerId: string): SingleViewHorizonType | null {
  for (const [horizon, prefix] of Object.entries(SINGLE_VIEW_CONTAINER_PREFIXES)) {
    if (containerId.startsWith(prefix)) {
      return horizon as SingleViewHorizonType
    }
  }
  return null
}

/**
 * 查找目标所属的容器ID（单View版本）- 优化版本
 * 借鉴 example 的双重检查策略
 */
export function findGoalContainerInSingleView(goalId: string, containerGoals: Record<string, Goal[]>): string | null {
  // 首先检查goalId是否本身就是容器ID（快速路径）
  if (goalId in containerGoals) {
    return goalId
  }
  
  // 然后查找包含该目标ID的容器（遍历查找）
  const container = Object.keys(containerGoals).find(containerId =>
    containerGoals[containerId].some(goal => goal.id === goalId)
  )
  
  return container || null
}

/**
 * 验证单View跨列移动是否有效
 */
export function isValidSingleViewCrossColumnMove(sourceContainerId: string, targetContainerId: string): boolean {
  // 不能移动到相同容器
  if (sourceContainerId === targetContainerId) {
    return false
  }

  // 获取源和目标的时间维度
  const sourceHorizon = getSingleViewHorizonFromContainerId(sourceContainerId)
  const targetHorizon = getSingleViewHorizonFromContainerId(targetContainerId)

  // 必须都是有效的时间维度
  if (sourceHorizon === null || targetHorizon === null) {
    return false
  }

  // 定义允许的跨列移动模式
  const allowedMoves = {
    // DaysView: 日与日之间，日与周之间
    'day': ['day', 'weekInDays'],
    'weekInDays': ['day', 'weekInDays'],
    
    // WeeksView: 周与周之间，周与月之间
    'week': ['week', 'monthInWeeks'],
    'monthInWeeks': ['week', 'monthInWeeks'],
    
    // MonthsView: 月与月之间，月与年之间
    'month': ['month', 'yearInMonths'],
    'yearInMonths': ['month', 'yearInMonths'],
    
    // YearsView: 年与年之间
    'year': ['year']
  }

  const allowedTargets = allowedMoves[sourceHorizon as keyof typeof allowedMoves]
  return allowedTargets ? allowedTargets.includes(targetHorizon) : false
}

/**
 * 根据目标容器和时间上下文更新目标的时间字段（DaysView版本）
 */
export function updateGoalTimeFieldsForDaysView(
  _goal: Goal, 
  targetContainerId: string, 
  allDays: Date[]
): Partial<Goal> {
  const targetHorizon = getSingleViewHorizonFromContainerId(targetContainerId)
  
  if (!targetHorizon) {
    throw new Error(`Invalid container ID: ${targetContainerId}`)
  }

  const updates: Partial<Goal> = {}

  if (targetHorizon === 'day') {
    // 从容器ID解析目标日期
    const dateStr = targetContainerId.replace(SINGLE_VIEW_CONTAINER_PREFIXES.day, '')
    const targetDate = new Date(dateStr)
    
    if (isNaN(targetDate.getTime())) {
      throw new Error(`Invalid date in container ID: ${targetContainerId}`)
    }

    const year = targetDate.getFullYear()
    const month = targetDate.getMonth() + 1
    const weekNumber = getWeekNumber(targetDate)

    updates.horizon = 'days'
    updates.plannedYear = year
    updates.plannedMonth = month
    updates.plannedWeek = weekNumber
    updates.plannedDay = new Date(targetDate)
    updates.plannedDay.setHours(0, 0, 0, 0)
    
  } else if (targetHorizon === 'weekInDays') {
    // 移动到周列，使用第二天作为参考
    const referenceDay = allDays.length > 1 ? allDays[1] : allDays[0]
    const year = referenceDay.getFullYear()
    const month = referenceDay.getMonth() + 1
    const weekNumber = getWeekNumber(referenceDay)

    updates.horizon = 'weeks'
    updates.plannedYear = year
    updates.plannedMonth = month
    updates.plannedWeek = weekNumber
    updates.plannedDay = undefined
  }

  return updates
}

/**
 * 根据目标容器和时间上下文更新目标的时间字段（WeeksView版本）
 */
export function updateGoalTimeFieldsForWeeksView(
  _goal: Goal, 
  targetContainerId: string, 
  allWeeks: { weekNumber: number; year: number }[]
): Partial<Goal> {
  const targetHorizon = getSingleViewHorizonFromContainerId(targetContainerId)
  
  if (!targetHorizon) {
    throw new Error(`Invalid container ID: ${targetContainerId}`)
  }

  const updates: Partial<Goal> = {}

  if (targetHorizon === 'week') {
    // 从容器ID解析目标周数据
    const weekStr = targetContainerId.replace(SINGLE_VIEW_CONTAINER_PREFIXES.week, '')
    const [yearStr, weekStr2] = weekStr.split('-')
    const year = parseInt(yearStr)
    const weekNumber = parseInt(weekStr2)
    
    if (isNaN(year) || isNaN(weekNumber)) {
      throw new Error(`Invalid week data in container ID: ${targetContainerId}`)
    }

    // 计算该周对应的月份
    const firstDayOfYear = new Date(year, 0, 1)
    const firstDayOfWeek = firstDayOfYear.getDay()
    const mondayOffset = firstDayOfWeek === 0 ? -6 : -(firstDayOfWeek - 1)
    const firstMonday = new Date(firstDayOfYear)
    firstMonday.setDate(firstDayOfYear.getDate() + mondayOffset)
    
    const weekStart = new Date(firstMonday)
    weekStart.setDate(firstMonday.getDate() + (weekNumber - 1) * 7)
    const month = weekStart.getMonth() + 1

    updates.horizon = 'weeks'
    updates.plannedYear = year
    updates.plannedMonth = month
    updates.plannedWeek = weekNumber
    updates.plannedDay = undefined
    
  } else if (targetHorizon === 'monthInWeeks') {
    // 移动到月列，使用第二周作为参考
    const referenceWeek = allWeeks.length > 1 ? allWeeks[1] : allWeeks[0]
    
    // 计算该周对应的月份
    const firstDayOfYear = new Date(referenceWeek.year, 0, 1)
    const firstDayOfWeek = firstDayOfYear.getDay()
    const mondayOffset = firstDayOfWeek === 0 ? -6 : -(firstDayOfWeek - 1)
    const firstMonday = new Date(firstDayOfYear)
    firstMonday.setDate(firstDayOfYear.getDate() + mondayOffset)
    
    const weekStart = new Date(firstMonday)
    weekStart.setDate(firstMonday.getDate() + (referenceWeek.weekNumber - 1) * 7)
    const month = weekStart.getMonth() + 1

    updates.horizon = 'months'
    updates.plannedYear = referenceWeek.year
    updates.plannedMonth = month
    updates.plannedWeek = undefined
    updates.plannedDay = undefined
  }

  return updates
}

/**
 * 根据目标容器和时间上下文更新目标的时间字段（MonthsView版本）
 */
export function updateGoalTimeFieldsForMonthsView(
  _goal: Goal, 
  targetContainerId: string, 
  allMonths: { monthIndex: number; year: number }[]
): Partial<Goal> {
  const targetHorizon = getSingleViewHorizonFromContainerId(targetContainerId)
  
  if (!targetHorizon) {
    throw new Error(`Invalid container ID: ${targetContainerId}`)
  }

  const updates: Partial<Goal> = {}

  if (targetHorizon === 'month') {
    // 从容器ID解析目标月份数据
    const monthStr = targetContainerId.replace(SINGLE_VIEW_CONTAINER_PREFIXES.month, '')
    const [yearStr, monthStr2] = monthStr.split('-')
    const year = parseInt(yearStr)
    const month = parseInt(monthStr2)
    
    if (isNaN(year) || isNaN(month)) {
      throw new Error(`Invalid month data in container ID: ${targetContainerId}`)
    }

    updates.horizon = 'months'
    updates.plannedYear = year
    updates.plannedMonth = month
    updates.plannedWeek = undefined
    updates.plannedDay = undefined
    
  } else if (targetHorizon === 'yearInMonths') {
    // 移动到年列，使用第二月作为参考
    const referenceMonth = allMonths.length > 1 ? allMonths[1] : allMonths[0]

    updates.horizon = 'years'
    updates.plannedYear = referenceMonth.year
    updates.plannedMonth = undefined
    updates.plannedWeek = undefined
    updates.plannedDay = undefined
  }

  return updates
}

/**
 * 根据目标容器和时间上下文更新目标的时间字段（YearsView版本）
 */
export function updateGoalTimeFieldsForYearsView(
  _goal: Goal, 
  targetContainerId: string
): Partial<Goal> {
  const targetHorizon = getSingleViewHorizonFromContainerId(targetContainerId)
  
  if (!targetHorizon) {
    throw new Error(`Invalid container ID: ${targetContainerId}`)
  }

  if (targetHorizon !== 'year') {
    throw new Error(`Invalid target horizon for YearsView: ${targetHorizon}`)
  }

  // 从容器ID解析目标年份
  const yearStr = targetContainerId.replace(SINGLE_VIEW_CONTAINER_PREFIXES.year, '')
  const year = parseInt(yearStr)
  
  if (isNaN(year)) {
    throw new Error(`Invalid year in container ID: ${targetContainerId}`)
  }

  const updates: Partial<Goal> = {
    horizon: 'years',
    plannedYear: year,
    plannedMonth: undefined,
    plannedWeek: undefined,
    plannedDay: undefined
  }

  return updates
}
