import { Task, ActivityLog } from '../types'

export interface WeekStats {
  weekLabel: string    // "W35" 格式
  completed: number    // 完成任务数
  pending: number      // 未完成任务数
  total: number        // 总任务数
}

export interface MonthlyStats {
  month: string        // "2024-11" 格式
  monthLabel: string   // "NOV" 格式
  weeks: WeekStats[]   // 4周数据
}

export interface MonthStats {
  monthLabel: string   // "1月", "2月"... "12月"
  completed: number    // 完成任务数
  pending: number      // 未完成任务数
  total: number        // 总任务数
}

export interface YearlyStats {
  year: number         // 年份 2024, 2025...
  months: MonthStats[] // 12个月数据
}

export interface HeatmapData {
  date: string         // "2024-01-15" 格式
  dayOfWeek: number    // 0-6 (周日到周六)
  weekIndex: number    // 0-51 (年内周数索引)
  taskCount: number    // 完成任务数量
  intensity: number    // 0-4 强度等级
}

export interface ActivityHeatmap {
  startDate: Date      // 365天前的日期
  endDate: Date        // 当前日期
  totalDays: number    // 365
  data: HeatmapData[]  // 365个数据点
  maxTasks: number     // 最大任务数（用于强度计算）
}

class InsightService {
  /**
   * 生成年统计数据（最近2年）
   */
  generateYearlyStats(tasks: Task[], workspaceId: string): YearlyStats[] {
    const workspaceTasks = tasks.filter(task => task.workspaceId === workspaceId)
    const result: YearlyStats[] = []
    const now = new Date()
    const currentYear = now.getFullYear()
    
    // 生成最近2年的数据
    for (let i = 1; i >= 0; i--) {
      const targetYear = currentYear - i
      
      // 创建年度模板
      const yearStats = this.createYearTemplate(targetYear)
      
      // 填充实际数据 - 统计在该年计划的所有任务
      yearStats.months.forEach(monthStats => {
        const monthNumber = this.getMonthNumberFromLabel(monthStats.monthLabel)
        
        // 筛选条件：在该年该月计划的任务
        const monthTasks = workspaceTasks.filter(task => {
          // 基础条件：必须有年计划且年份匹配
          if (!task.plannedYear || task.plannedYear !== targetYear) return false
          
          // 精确匹配：有月计划的任务必须月份匹配，无月计划的任务归入所有月份
          return !task.plannedMonth || task.plannedMonth === monthNumber
        })
        
        monthStats.completed = monthTasks.filter(task => task.completed).length
        monthStats.pending = monthTasks.filter(task => !task.completed).length
        monthStats.total = monthTasks.length
      })
      
      result.push(yearStats)
    }
    
    return result
  }

  /**
   * 生成任务活动热力图（最近365天）
   */
  generateActivityHeatmap(tasks: Task[], workspaceId: string): ActivityHeatmap {
    const workspaceTasks = tasks.filter(task => task.workspaceId === workspaceId)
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
    
    // 统计每日完成任务数量
    const dailyTaskCounts = new Map<string, number>()
    
    workspaceTasks
      .filter(task => task.completed) // 只统计已完成任务
      .forEach(task => {
        if (!task.updatedAt) return
        
        const taskDate = new Date(task.updatedAt)
        if (taskDate >= startDate && taskDate <= now) {
          const dateKey = taskDate.toISOString().split('T')[0]
          dailyTaskCounts.set(dateKey, (dailyTaskCounts.get(dateKey) || 0) + 1)
        }
      })
    
    // 计算最大任务数用于强度等级
    const maxTasks = Math.max(...Array.from(dailyTaskCounts.values()), 1)
    
    // 填充实际数据
    heatmapTemplate.data.forEach(dayData => {
      const taskCount = dailyTaskCounts.get(dayData.date) || 0
      dayData.taskCount = taskCount
      dayData.intensity = this.calculateIntensity(taskCount, maxTasks)
    })
    
    heatmapTemplate.maxTasks = maxTasks
    return heatmapTemplate
  }

  /**
   * 生成月统计数据（最近4个月）
   */
  generateMonthlyStats(tasks: Task[], workspaceId: string): MonthlyStats[] {
    const workspaceTasks = tasks.filter(task => task.workspaceId === workspaceId)
    const result: MonthlyStats[] = []
    const now = new Date()
    
    // 生成最近4个月的数据
    for (let i = 3; i >= 0; i--) {
      const targetDate = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const year = targetDate.getFullYear()
      const month = targetDate.getMonth()
      
      // 创建月度模板
      const monthStats = this.createMonthTemplate(year, month)
      
      // 填充实际数据 - 统计在该周计划的所有任务
      monthStats.weeks.forEach(weekStats => {
        const weekNumber = parseInt(weekStats.weekLabel.substring(1))
        
        // 筛选条件：在该周计划的任务
        const weekTasks = workspaceTasks.filter(task => {
          // 必须有周计划字段
          if (!task.plannedWeek || !task.plannedYear) return false
          
          // 必须在目标年份和周数
          return task.plannedYear === year && task.plannedWeek === weekNumber
        })
        
        weekStats.completed = weekTasks.filter(task => task.completed).length
        weekStats.pending = weekTasks.filter(task => !task.completed).length
        weekStats.total = weekTasks.length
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
      const dateString = currentDate.toISOString().split('T')[0]
      const dayOfWeek = currentDate.getDay() // 0=周日, 6=周六
      
      // 使用基于起始日期的相对周数，确保跨年正确
      const daysSinceStart = Math.floor((currentDate.getTime() - startDate.getTime()) / (24 * 60 * 60 * 1000))
      const weekIndex = Math.floor(daysSinceStart / 7)
      
      data.push({
        date: dateString,
        dayOfWeek,
        weekIndex, // 不再限制周数，使用实际计算值
        taskCount: 0,
        intensity: 0
      })
      
      currentDate.setDate(currentDate.getDate() + 1)
    }
    
    return {
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      totalDays: data.length,
      data,
      maxTasks: 0
    }
  }
  
  private calculateIntensity(taskCount: number, maxTasks: number): number {
    if (taskCount === 0) return 0
    if (taskCount <= 2) return 1
    if (taskCount <= 5) return 2
    if (taskCount <= 9) return 3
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