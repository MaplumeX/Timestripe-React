/**
 * 容器ID标准化管理工具
 * 
 * 职责：
 * - 统一Calendar模块的容器ID生成规则
 * - 提供容器类型解析和验证功能
 * - 简化容器ID的维护和扩展
 * 
 * 设计原则：
 * - 所有Calendar容器使用 `calendar-` 前缀
 * - 格式统一：`calendar-{type}-{identifier}`
 * - 支持类型安全的容器ID管理
 */

export type CalendarContainerType = 'year' | 'month' | 'day' | 'week'

export interface CalendarContainerIds {
  year: string
  month: string
}

/**
 * Calendar模块标准化容器ID工具
 */
export class CalendarContainerUtils {
  
  /**
   * 生成年度目标容器ID
   */
  static getYearId(year: number): string {
    return `calendar-year-${year}`
  }
  
  /**
   * 生成月度目标容器ID
   */
  static getMonthId(year: number, month: number): string {
    return `calendar-month-${year}-${month}`
  }
  
  /**
   * 生成日期容器ID
   */
  static getDayId(date: Date): string {
    const y = date.getFullYear()
    const m = String(date.getMonth() + 1).padStart(2, '0')
    const d = String(date.getDate()).padStart(2, '0')
    return `calendar-day-${y}-${m}-${d}`
  }
  
  /**
   * 生成周容器ID
   */
  static getWeekId(year: number, weekNumber: number): string {
    return `calendar-week-${year}-${weekNumber}`
  }
  
  /**
   * 生成基础容器IDs（年度+月度）
   */
  static getBaseContainerIds(year: number, month: number): CalendarContainerIds {
    return {
      year: this.getYearId(year),
      month: this.getMonthId(year, month)
    }
  }
  
  /**
   * 解析容器ID获取类型
   */
  static parseContainerType(containerId: string): CalendarContainerType | null {
    if (!containerId.startsWith('calendar-')) {
      return null
    }
    
    if (containerId.startsWith('calendar-year-')) return 'year'
    if (containerId.startsWith('calendar-month-')) return 'month'
    if (containerId.startsWith('calendar-day-')) return 'day'
    if (containerId.startsWith('calendar-week-')) return 'week'
    
    return null
  }
  
  /**
   * 验证容器ID格式是否正确
   */
  static isValidCalendarContainerId(containerId: string): boolean {
    return this.parseContainerType(containerId) !== null
  }
  
  /**
   * 从容器ID解析年份
   */
  static parseYear(containerId: string): number | null {
    const type = this.parseContainerType(containerId)
    if (!type) return null
    
    const parts = containerId.split('-')
    if (parts.length < 3) return null
    
    const year = parseInt(parts[2], 10)
    return isNaN(year) ? null : year
  }
  
  /**
   * 从容器ID解析月份（仅适用于月度容器）
   */
  static parseMonth(containerId: string): number | null {
    if (!containerId.startsWith('calendar-month-')) return null
    
    const parts = containerId.split('-')
    if (parts.length < 4) return null
    
    const month = parseInt(parts[3], 10)
    return isNaN(month) ? null : month
  }
  
  /**
   * 检查是否为Calendar模块的容器ID
   */
  static isCalendarContainer(containerId: string): boolean {
    return containerId.startsWith('calendar-')
  }
  
  /**
   * 获取容器ID的友好显示名称
   */
  static getDisplayName(containerId: string): string {
    const type = this.parseContainerType(containerId)
    if (!type) return containerId
    
    const year = this.parseYear(containerId)
    
    switch (type) {
      case 'year':
        return `${year}年目标`
      case 'month': {
        const month = this.parseMonth(containerId)
        return `${year}年${month}月目标`
      }
      case 'day':
        return `日期目标`
      case 'week':
        return `周目标`
      default:
        return containerId
    }
  }
}

/**
 * 快捷方法导出，便于直接使用
 */
export const {
  getYearId,
  getMonthId, 
  getDayId,
  getWeekId,
  getBaseContainerIds,
  parseContainerType,
  isValidCalendarContainerId,
  parseYear,
  parseMonth,
  isCalendarContainer,
  getDisplayName
} = CalendarContainerUtils

/**
 * 类型守卫：检查是否为有效的Calendar容器ID
 */
export function isCalendarContainerId(containerId: string): containerId is string {
  return CalendarContainerUtils.isValidCalendarContainerId(containerId)
}

/**
 * 默认导出工具类
 */
export default CalendarContainerUtils
