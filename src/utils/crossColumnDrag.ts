import { Task } from '../types'

/**
 * 跨列拖拽工具函数
 */

// 时间容器标识格式
export const CONTAINER_PREFIXES = {
  day: 'day-',
  week: 'week-',
  month: 'month-',
  year: 'year-'
} as const

export type HorizonType = keyof typeof CONTAINER_PREFIXES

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
 * 从容器ID解析时间维度类型
 */
export function getHorizonFromContainerId(containerId: string): HorizonType | null {
  for (const [horizon, prefix] of Object.entries(CONTAINER_PREFIXES)) {
    if (containerId.startsWith(prefix)) {
      return horizon as HorizonType
    }
  }
  return null
}

/**
 * 查找任务所属的容器ID
 */
export function findTaskContainer(taskId: string, containerTasks: Record<string, Task[]>): string | null {
  for (const [containerId, tasks] of Object.entries(containerTasks)) {
    if (tasks.some(task => task.id === taskId)) {
      return containerId
    }
  }
  return null
}

/**
 * 根据目标容器和参考日期更新任务的时间字段
 */
export function updateTaskTimeFields(_task: Task, targetContainerId: string, referenceDate: Date): Partial<Task> {
  const targetHorizon = getHorizonFromContainerId(targetContainerId)
  
  if (!targetHorizon) {
    throw new Error(`Invalid container ID: ${targetContainerId}`)
  }

  const year = referenceDate.getFullYear()
  const month = referenceDate.getMonth() + 1
  const weekNumber = getWeekNumber(referenceDate)

  // 基础更新：设置horizon
  const updates: Partial<Task> = {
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
 * 从容器任务映射中移除任务
 */
export function removeTaskFromContainer(
  containerTasks: Record<string, Task[]>, 
  containerId: string, 
  taskId: string
): Record<string, Task[]> {
  return {
    ...containerTasks,
    [containerId]: containerTasks[containerId]?.filter(task => task.id !== taskId) || []
  }
}

/**
 * 向容器添加任务
 */
export function addTaskToContainer(
  containerTasks: Record<string, Task[]>, 
  containerId: string, 
  task: Task,
  index?: number
): Record<string, Task[]> {
  const containerTaskList = [...(containerTasks[containerId] || [])]
  
  if (index !== undefined) {
    containerTaskList.splice(index, 0, task)
  } else {
    containerTaskList.push(task)
  }

  return {
    ...containerTasks,
    [containerId]: containerTaskList
  }
}