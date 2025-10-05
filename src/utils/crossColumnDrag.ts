import { Goal } from '../types'

/**
 * 跨列拖拽工具函数 - 增强版，支持Calendar模块
 */

// 时间容器标识格式
export const CONTAINER_PREFIXES = {
  day: 'day-',
  week: 'week-',
  month: 'month-',
  year: 'year-'
} as const

// Calendar模块特定容器格式 - 统一使用calendar前缀
export const CALENDAR_CONTAINER_PREFIXES = {
  calendarYear: 'calendar-year-',
  calendarMonth: 'calendar-month-',
  calendarDay: 'calendar-day-',
  calendarWeek: 'calendar-week-'
} as const

export type HorizonType = keyof typeof CONTAINER_PREFIXES
export type CalendarContainerType = keyof typeof CALENDAR_CONTAINER_PREFIXES

/**
 * 生成时间容器ID
 */
export function generateContainerIds(referenceDate: Date) {
  const year = referenceDate.getFullYear()
  const month = referenceDate.getMonth() + 1
  const weekNumber = getWeekNumber(referenceDate)
  const dateStr = referenceDate.toISOString().split('T')[0]

  return {
    day: `${CONTAINER_PREFIXES.day}${dateStr}`,
    week: `${CONTAINER_PREFIXES.week}${year}-${weekNumber}`,
    month: `${CONTAINER_PREFIXES.month}${year}-${month}`,
    year: `${CONTAINER_PREFIXES.year}${year}`
  }
}

/**
 * 生成Calendar模块特定的容器ID
 */
export function generateCalendarContainerIds(year: number, month: number) {
  return {
    year: `${CALENDAR_CONTAINER_PREFIXES.calendarYear}${year}`,
    month: `${CALENDAR_CONTAINER_PREFIXES.calendarMonth}${year}-${month}`
  }
}

/**
 * 生成统一的Calendar容器ID - 包含日历网格的day和week容器
 */
export function generateUnifiedCalendarContainerIds(year: number, month: number) {
  const baseIds = {
    year: `${CALENDAR_CONTAINER_PREFIXES.calendarYear}${year}`,
    month: `${CALENDAR_CONTAINER_PREFIXES.calendarMonth}${year}-${month}`
  }
  
  return baseIds
}

/**
 * 生成Calendar日容器ID
 */
export function generateCalendarDayContainerId(date: Date): string {
  return `${CALENDAR_CONTAINER_PREFIXES.calendarDay}${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
}

/**
 * 生成Calendar周容器ID
 */
export function generateCalendarWeekContainerId(year: number, weekNumber: number): string {
  return `${CALENDAR_CONTAINER_PREFIXES.calendarWeek}${year}-${weekNumber}`
}

/**
 * 从容器ID解析时间维度类型 - 增强版
 */
export function getHorizonFromContainerId(containerId: string): HorizonType | CalendarContainerType | null {
  // 首先检查标准格式
  for (const [horizon, prefix] of Object.entries(CONTAINER_PREFIXES)) {
    if (containerId.startsWith(prefix)) {
      return horizon as HorizonType
    }
  }
  
  // 然后检查Calendar模块特定格式
  for (const [calendarType, prefix] of Object.entries(CALENDAR_CONTAINER_PREFIXES)) {
    if (containerId.startsWith(prefix)) {
      return calendarType as CalendarContainerType
    }
  }
  
  return null
}

/**
 * 判断是否为Calendar模块的容器ID
 */
export function isCalendarContainerId(containerId: string): boolean {
  return Object.values(CALENDAR_CONTAINER_PREFIXES).some(prefix => containerId.startsWith(prefix))
}

/**
 * 将Calendar模块容器ID转换为标准时间维度
 */
export function mapCalendarContainerToHorizon(containerId: string): HorizonType | null {
  if (containerId.startsWith(CALENDAR_CONTAINER_PREFIXES.calendarYear)) {
    return 'year'
  }
  if (containerId.startsWith(CALENDAR_CONTAINER_PREFIXES.calendarMonth)) {
    return 'month'
  }
  if (containerId.startsWith(CALENDAR_CONTAINER_PREFIXES.calendarDay)) {
    return 'day'
  }
  if (containerId.startsWith(CALENDAR_CONTAINER_PREFIXES.calendarWeek)) {
    return 'week'
  }
  return null
}

/**
 * 查找目标所属的容器ID
 */
export function findGoalContainer(goalId: string, containerGoals: Record<string, Goal[]>): string | null {
  for (const [containerId, goals] of Object.entries(containerGoals)) {
    if (goals.some(goal => goal.id === goalId)) {
      return containerId
    }
  }
  return null
}

/**
 * 根据目标容器和参考日期更新目标的时间字段 - 增强版
 */
export function updateGoalTimeFields(goal: Goal, targetContainerId: string, referenceDate: Date): Partial<Goal> {
  let targetHorizon = getHorizonFromContainerId(targetContainerId)
  
  // 如果是Calendar容器，映射到标准时间维度
  if (isCalendarContainerId(targetContainerId)) {
    targetHorizon = mapCalendarContainerToHorizon(targetContainerId)
  }
  
  if (!targetHorizon) {
    throw new Error(`Invalid container ID: ${targetContainerId}`)
  }

  const year = referenceDate.getFullYear()
  const month = referenceDate.getMonth() + 1
  const weekNumber = getWeekNumber(referenceDate)

  // 基础更新：设置horizon
  const updates: Partial<Goal> = {
    horizon: targetHorizon === 'day' ? 'days' : 
             targetHorizon === 'week' ? 'weeks' :
             targetHorizon === 'month' ? 'months' : 'years'
  }

  // 清空所有可选时间字段，然后根据目标维度设置
  updates.plannedDay = undefined
  updates.plannedWeek = undefined
  updates.plannedMonth = undefined

  // 根据目标时间维度设置相应字段
  switch (targetHorizon) {
    case 'day':
      updates.plannedYear = year
      updates.plannedMonth = month
      updates.plannedWeek = weekNumber
      updates.plannedDay = new Date(referenceDate)
      updates.plannedDay.setHours(0, 0, 0, 0)
      break
      
    case 'week':
      updates.plannedYear = year
      updates.plannedMonth = month
      updates.plannedWeek = weekNumber
      break
      
    case 'month':
      updates.plannedYear = year
      updates.plannedMonth = month
      break
      
    case 'year':
      updates.plannedYear = year
      break
  }

  return updates
}

/**
 * 计算一年中的周数（周一为一周开始）
 */
function getWeekNumber(date: Date): number {
  const startOfYear = new Date(date.getFullYear(), 0, 1)
  
  // 找到年初第一个周一
  const firstDayOfWeek = startOfYear.getDay()
  const mondayOffset = firstDayOfWeek === 0 ? -6 : -(firstDayOfWeek - 1)
  const firstMonday = new Date(startOfYear)
  firstMonday.setDate(startOfYear.getDate() + mondayOffset)
  
  // 计算基于周一开始的周数
  const diff = date.getTime() - firstMonday.getTime()
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))
  return Math.floor(days / 7) + 1
}

/**
 * 验证跨列移动是否有效
 */
export function isValidCrossColumnMove(sourceContainerId: string, targetContainerId: string): boolean {
  // 不能移动到相同容器
  if (sourceContainerId === targetContainerId) {
    return false
  }

  // 获取源和目标的时间维度
  const sourceHorizon = getHorizonFromContainerId(sourceContainerId)
  const targetHorizon = getHorizonFromContainerId(targetContainerId)

  // 必须都是有效的时间维度
  return sourceHorizon !== null && targetHorizon !== null
}

/**
 * 从容器目标映射中移除目标
 */
export function removeGoalFromContainer(
  containerGoals: Record<string, Goal[]>, 
  containerId: string, 
  goalId: string
): Record<string, Goal[]> {
  return {
    ...containerGoals,
    [containerId]: containerGoals[containerId]?.filter(goal => goal.id !== goalId) || []
  }
}

/**
 * 向容器添加目标
 */
export function addGoalToContainer(
  containerGoals: Record<string, Goal[]>, 
  containerId: string, 
  goal: Goal,
  index?: number
): Record<string, Goal[]> {
  const containerGoalList = [...(containerGoals[containerId] || [])]
  
  if (index !== undefined) {
    containerGoalList.splice(index, 0, goal)
  } else {
    containerGoalList.push(goal)
  }

  return {
    ...containerGoals,
    [containerId]: containerGoalList
  }
}