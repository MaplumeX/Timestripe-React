import { Task } from '../types'

/**
 * 生成任务的时间段唯一标识符
 * @param task 任务对象
 * @returns 时间段标识符，如 "days:2024-08-27", "weeks:2024-W34"
 */
export function generateTimeSegmentKey(task: Task): string {
  switch (task.horizon) {
    case 'days':
      if (!task.plannedDay) {
        throw new Error('Day task must have plannedDay')
      }
      return `days:${task.plannedDay.toISOString().split('T')[0]}`
    
    case 'weeks':
      if (!task.plannedWeek) {
        throw new Error('Week task must have plannedWeek')
      }
      return `weeks:${task.plannedYear}-W${String(task.plannedWeek).padStart(2, '0')}`
    
    case 'months':
      if (!task.plannedMonth) {
        throw new Error('Month task must have plannedMonth')
      }
      return `months:${task.plannedYear}-${String(task.plannedMonth).padStart(2, '0')}`
    
    case 'years':
      return `years:${task.plannedYear}`
    
    case 'hours':
      if (!task.plannedDay) {
        throw new Error('Hour task must have plannedDay')
      }
      return `hours:${task.plannedDay.toISOString().split('T')[0]}`
    
    default:
      throw new Error(`Unsupported horizon: ${task.horizon}`)
  }
}

/**
 * 从参考日期和horizon生成时间段标识符
 * @param horizon 时间地平线
 * @param referenceDate 参考日期
 * @returns 时间段标识符
 */
export function generateTimeSegmentKeyFromDate(
  horizon: Task['horizon'], 
  referenceDate: Date
): string {
  const year = referenceDate.getFullYear()
  
  switch (horizon) {
    case 'days':
    case 'hours':
      return `${horizon}:${referenceDate.toISOString().split('T')[0]}`
    
    case 'weeks': {
      const weekNumber = getWeekNumber(referenceDate)
      return `weeks:${year}-W${String(weekNumber).padStart(2, '0')}`
    }
    
    case 'months': {
      const month = referenceDate.getMonth() + 1
      return `months:${year}-${String(month).padStart(2, '0')}`
    }
    
    case 'years':
      return `years:${year}`
    
    default:
      throw new Error(`Unsupported horizon: ${horizon}`)
  }
}

/**
 * 获取日期所在的年内周数
 * @param date 日期对象
 * @returns 年内第几周 (1-53)
 */
function getWeekNumber(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  const dayNum = d.getUTCDay() || 7
  d.setUTCDate(d.getUTCDate() + 4 - dayNum)
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1))
  return Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7)
}

/**
 * 检查任务是否属于指定的时间段
 * @param task 任务对象
 * @param targetTimeSegmentKey 目标时间段标识符
 * @returns 是否匹配
 */
export function taskMatchesTimeSegment(task: Task, targetTimeSegmentKey: string): boolean {
  try {
    const taskTimeSegmentKey = generateTimeSegmentKey(task)
    return taskTimeSegmentKey === targetTimeSegmentKey
  } catch (error) {
    console.warn('Error matching task time segment:', error)
    return false
  }
}

/**
 * 按时间段对任务进行分组
 * @param tasks 任务数组
 * @returns 按时间段分组的任务映射
 */
export function groupTasksByTimeSegment(tasks: Task[]): Record<string, Task[]> {
  const groups: Record<string, Task[]> = {}
  
  for (const task of tasks) {
    try {
      const timeSegmentKey = generateTimeSegmentKey(task)
      if (!groups[timeSegmentKey]) {
        groups[timeSegmentKey] = []
      }
      groups[timeSegmentKey].push(task)
    } catch (error) {
      console.warn('Error grouping task:', task, error)
    }
  }
  
  // 对每个时间段内的任务按创建时间排序
  for (const timeSegmentKey in groups) {
    groups[timeSegmentKey].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
  }
  
  return groups
}