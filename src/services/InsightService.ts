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