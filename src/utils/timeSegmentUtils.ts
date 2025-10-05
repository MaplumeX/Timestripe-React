import { Goal } from '../types'

/**
 * 生成目标的时间段唯一标识符
 * @param goal 目标对象
 * @returns 时间段标识符，如 "days:2024-08-27", "weeks:2024-W34"
 */
export function generateTimeSegmentKey(goal: Goal): string {
  switch (goal.horizon) {
    case 'days':
      if (!goal.plannedDay) {
        throw new Error('Day goal must have plannedDay')
      }
      return `days:${goal.plannedDay.toISOString().split('T')[0]}`
    
    case 'weeks':
      if (!goal.plannedWeek) {
        throw new Error('Week goal must have plannedWeek')
      }
      return `weeks:${goal.plannedYear}-W${String(goal.plannedWeek).padStart(2, '0')}`
    
    case 'months':
      if (!goal.plannedMonth) {
        throw new Error('Month goal must have plannedMonth')
      }
      return `months:${goal.plannedYear}-${String(goal.plannedMonth).padStart(2, '0')}`
    
    case 'years':
      return `years:${goal.plannedYear}`
    
    case 'hours':
      if (!goal.plannedDay) {
        throw new Error('Hour goal must have plannedDay')
      }
      return `hours:${goal.plannedDay.toISOString().split('T')[0]}`
    
    default:
      throw new Error(`Unsupported horizon: ${goal.horizon}`)
  }
}

/**
 * 从参考日期和horizon生成时间段标识符
 * @param horizon 时间地平线
 * @param referenceDate 参考日期
 * @returns 时间段标识符
 */
export function generateTimeSegmentKeyFromDate(
  horizon: Goal['horizon'], 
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
 * 检查目标是否属于指定的时间段
 * @param goal 目标对象
 * @param targetTimeSegmentKey 目标时间段标识符
 * @returns 是否匹配
 */
export function goalMatchesTimeSegment(goal: Goal, targetTimeSegmentKey: string): boolean {
  try {
    const goalTimeSegmentKey = generateTimeSegmentKey(goal)
    return goalTimeSegmentKey === targetTimeSegmentKey
  } catch (error) {
    console.warn('Error matching goal time segment:', error)
    return false
  }
}

/**
 * 按时间段对目标进行分组
 * @param goals 目标数组
 * @returns 按时间段分组的目标映射
 */
export function groupGoalsByTimeSegment(goals: Goal[]): Record<string, Goal[]> {
  const groups: Record<string, Goal[]> = {}
  
  for (const goal of goals) {
    try {
      const timeSegmentKey = generateTimeSegmentKey(goal)
      if (!groups[timeSegmentKey]) {
        groups[timeSegmentKey] = []
      }
      groups[timeSegmentKey].push(goal)
    } catch (error) {
      console.warn('Error grouping goal:', goal, error)
    }
  }
  
  // 对每个时间段内的目标按创建时间排序
  for (const timeSegmentKey in groups) {
    groups[timeSegmentKey].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
  }
  
  return groups
}