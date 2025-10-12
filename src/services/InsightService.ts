import { Goal, ActivityLog } from '../types'
import { toDateKey } from '../utils/dateKey'

export interface WeekStats {
  weekLabel: string    // "W35" 格式
  completed: number    // 完成目标数
  pending: number      // 未完成目标数
  total: number        // 总目标数
}

export interface MonthlyStats {
  month: string        // "2024-11" 格式
  monthLabel: string   // "NOV" 格式
  weeks: WeekStats[]   // 4周数据
}

export interface MonthStats {
  monthLabel: string   // "1月", "2月"... "12月"
  completed: number    // 完成目标数
  pending: number      // 未完成目标数
  total: number        // 总目标数
}

export interface YearlyStats {
  year: number         // 年份 2024, 2025...
  months: MonthStats[] // 12个月数据
}

export interface HeatmapData {
  date: string         // "2024-01-15" 格式
  dayOfWeek: number    // 0-6 (周日到周六)
  weekIndex: number    // 0-51 (年内周数索引)
  goalCount: number    // 完成目标数量
  intensity: number    // 0-4 强度等级
}

export interface ActivityHeatmap {
  startDate: Date      // 365天前的日期
  endDate: Date        // 当前日期
  totalDays: number    // 365
  data: HeatmapData[]  // 365个数据点
  maxGoals: number     // 最大目标数（用于强度计算）
}

class InsightService {
  /**
   * 生成年统计数据（最近2年）
   */
  generateYearlyStats(goals: Goal[], workspaceId: number): YearlyStats[] {
    const workspaceGoals = goals.filter(goal => goal.workspaceId === workspaceId)
    const result: YearlyStats[] = []
    const now = new Date()
    const currentYear = now.getFullYear()
    
    // 生成最近2年的数据
    for (let i = 1; i >= 0; i--) {
      const targetYear = currentYear - i
      
      // 创建年度模板
      const yearStats = this.createYearTemplate(targetYear)
      
      // 填充实际数据 - 统计在该年计划的所有目标
      yearStats.months.forEach(monthStats => {
        const monthNumber = this.getMonthNumberFromLabel(monthStats.monthLabel)
        
        // 筛选条件：在该年该月计划的目标
        const monthGoals = workspaceGoals.filter(goal => {
          // 基础条件：必须有年计划且年份匹配
          if (!goal.plannedYear || goal.plannedYear !== targetYear) return false
          
          // 精确匹配：有月计划的目标必须月份匹配，无月计划的目标归入所有月份
          return !goal.plannedMonth || goal.plannedMonth === monthNumber
        })
        
        monthStats.completed = monthGoals.filter(goal => goal.completed).length
        monthStats.pending = monthGoals.filter(goal => !goal.completed).length
        monthStats.total = monthGoals.length
      })
      
      result.push(yearStats)
    }
    
    return result
  }

  /**
   * 生成目标活动热力图（最近365天）
   */
  generateActivityHeatmap(goals: Goal[], workspaceId: number): ActivityHeatmap {
    const workspaceGoals = goals.filter(goal => goal.workspaceId === workspaceId)
    const now = new Date()
    
    // 计算365天前的日期
    const tempStartDate = new Date(now)
    tempStartDate.setDate(tempStartDate.getDate() - 364) // 365天前
    
    // 调整到该周的周一，确保热力图以完整的周开始
    const startDate = new Date(tempStartDate)
    const dayOfWeek = startDate.getDay() // 0=周日, 1=周一...6=周六
    const daysToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1 // 计算到周一的天数
    startDate.setDate(startDate.getDate() - daysToMonday)
    
    // 创建热力图模板
    const heatmapTemplate = this.createHeatmapTemplate(startDate, now)
    
    // 统计每日完成目标数量
    const dailyGoalCounts = new Map<string, number>()
    
    workspaceGoals
      .filter(goal => goal.completed) // 只统计已完成目标
      .forEach(goal => {
        if (!goal.updatedAt) return
        
        const goalDate = new Date(goal.updatedAt)
        if (goalDate >= startDate && goalDate <= now) {
          const dateKey = toDateKey(goalDate)
          dailyGoalCounts.set(dateKey, (dailyGoalCounts.get(dateKey) || 0) + 1)
        }
      })
    
    // 计算最大目标数用于强度等级
    const maxGoals = Math.max(...Array.from(dailyGoalCounts.values()), 1)
    
    // 填充实际数据
    heatmapTemplate.data.forEach(dayData => {
      const goalCount = dailyGoalCounts.get(dayData.date) || 0
      dayData.goalCount = goalCount
      dayData.intensity = this.calculateIntensity(goalCount, maxGoals)
    })
    
    heatmapTemplate.maxGoals = maxGoals
    return heatmapTemplate
  }

  /**
   * 生成月统计数据（最近4个月）
   */
  generateMonthlyStats(goals: Goal[], workspaceId: number): MonthlyStats[] {
    const workspaceGoals = goals.filter(goal => goal.workspaceId === workspaceId)
    const result: MonthlyStats[] = []
    const now = new Date()
    
    // 生成最近4个月的数据
    for (let i = 3; i >= 0; i--) {
      const targetDate = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const year = targetDate.getFullYear()
      const month = targetDate.getMonth()
      
      // 创建月度模板
      const monthStats = this.createMonthTemplate(year, month)
      
      // 填充实际数据 - 统计在该周计划的所有目标
      monthStats.weeks.forEach(weekStats => {
        const weekNumber = parseInt(weekStats.weekLabel.substring(1))
        
        // 筛选条件：在该周计划的目标
        const weekGoals = workspaceGoals.filter(goal => {
          // 必须有周计划字段
          if (!goal.plannedWeek || !goal.plannedYear) return false
          
          // 必须在目标年份和周数
          return goal.plannedYear === year && goal.plannedWeek === weekNumber
        })
        
        weekStats.completed = weekGoals.filter(goal => goal.completed).length
        weekStats.pending = weekGoals.filter(goal => !goal.completed).length
        weekStats.total = weekGoals.length
      })
      
      result.push(monthStats)
    }
    
    return result
  }
  
  // 私有工具方法
  
  private createHeatmapTemplate(startDate: Date, endDate: Date): ActivityHeatmap {
    const data: HeatmapData[] = []
    const currentDate = new Date(startDate)
    
    // 生成365天的数据模板
    while (currentDate <= endDate) {
      const dateString = toDateKey(currentDate)
      const dayOfWeek = currentDate.getDay() // 0=周日, 6=周六
      
      // 使用基于起始日期的相对周数，确保跨年正确
      const daysSinceStart = Math.floor((currentDate.getTime() - startDate.getTime()) / (24 * 60 * 60 * 1000))
      const weekIndex = Math.floor(daysSinceStart / 7)
      
      data.push({
        date: dateString,
        dayOfWeek,
        weekIndex, // 不再限制周数，使用实际计算值
        goalCount: 0,
        intensity: 0
      })
      
      currentDate.setDate(currentDate.getDate() + 1)
    }
    
    return {
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      totalDays: data.length,
      data,
      maxGoals: 0
    }
  }
  
  private calculateIntensity(goalCount: number, maxGoals: number): number {
    if (goalCount === 0) return 0
    if (goalCount <= 2) return 1
    if (goalCount <= 5) return 2
    if (goalCount <= 9) return 3
    return 4
  }
  
  private createYearTemplate(year: number): YearlyStats {
    const months: MonthStats[] = []
    
    // 创建12个月的模板数据
    for (let month = 1; month <= 12; month++) {
      months.push({
        monthLabel: `${month}月`,
        completed: 0,
        pending: 0,
        total: 0
      })
    }
    
    return {
      year,
      months
    }
  }
  
  private getMonthNumberFromLabel(monthLabel: string): number {
    // 将"1月"、"2月"...转换为1、2...
    return parseInt(monthLabel.replace('月', ''))
  }
  
  private createMonthTemplate(year: number, month: number): MonthlyStats {
    const targetDate = new Date(year, month, 1)
    const weekLabels = this.generateWeekLabels(targetDate, 4)
    
    return {
      month: `${year}-${String(month + 1).padStart(2, '0')}`,
      monthLabel: targetDate.toLocaleDateString('en-US', { month: 'short' }).toUpperCase(),
      weeks: weekLabels.map(label => ({
        weekLabel: label,
        completed: 0,
        pending: 0,
        total: 0
      }))
    }
  }
  
  private getWeekNumber(date: Date): number {
    const startOfYear = new Date(date.getFullYear(), 0, 1)
    const days = Math.floor((date.getTime() - startOfYear.getTime()) / (24 * 60 * 60 * 1000))
    const weekNumber = Math.ceil((days + startOfYear.getDay() + 1) / 7)
    return weekNumber
  }
  
  private generateWeekLabels(startDate: Date, count: number = 4): string[] {
    const labels: string[] = []
    const currentDate = new Date(startDate)
    
    for (let i = 0; i < count; i++) {
      const weekNumber = this.getWeekNumber(currentDate)
      labels.push(`W${weekNumber.toString().padStart(2, '0')}`)
      currentDate.setDate(currentDate.getDate() + 7) // 下一周
    }
    
    return labels
  }
}

export const insightService = new InsightService()
