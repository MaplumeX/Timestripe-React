/**
 * Calendar视图排序状态工具
 * 
 * 职责：
 * - 管理Calendar模块的ViewSortStates与ContainerSortStates之间的映射
 * - 提供Calendar容器与ViewSortStates键名的转换逻辑
 * - 实现Calendar视图的排序状态同步机制
 * 
 * 设计原则：
 * - 固定容器（yearGoals, monthGoals）使用ViewSortStates管理
 * - 动态容器（日期、周容器）使用ContainerSortStates + 默认值机制
 * - 提供统一的接口隐藏复杂性
 */

import { SortType, SortDirection } from '../goalSorting'
import { CalendarContainerUtils } from './containerIdUtils'

/**
 * Calendar容器类型到ViewSortStates键名的映射
 */
export const CALENDAR_VIEW_SORT_KEYS = {
  YEAR_GOALS: 'yearGoals' as const,
  MONTH_GOALS: 'monthGoals' as const,
  DAY_DEFAULT: 'dayDefault' as const,
  WEEK_DEFAULT: 'weekDefault' as const
} as const

/**
 * Calendar排序状态工具类
 */
export class CalendarSortUtils {
  
  /**
   * 判断容器ID是否为固定容器（使用ViewSortStates管理）
   */
  static isFixedContainer(containerId: string): boolean {
    const containerType = CalendarContainerUtils.parseContainerType(containerId)
    if (containerType) {
      return containerType === 'year' || containerType === 'month'
    }
    
    // 兼容旧格式：直接检查前缀
    return containerId.startsWith('year-') || containerId.startsWith('month-')
  }
  
  /**
   * 判断容器ID是否为动态容器（使用ContainerSortStates管理）
   */
  static isDynamicContainer(containerId: string): boolean {
    const containerType = CalendarContainerUtils.parseContainerType(containerId)
    if (containerType) {
      return containerType === 'day' || containerType === 'week'
    }
    
    // 兼容旧格式：直接检查前缀
    return containerId.startsWith('day-') || containerId.startsWith('week-')
  }
  
  /**
   * 将容器ID映射到ViewSortStates的键名
   */
  static mapContainerToViewKey(containerId: string): keyof ViewSortStates['calendarView'] | null {
    // 优先使用新的标准化格式
    if (CalendarContainerUtils.isCalendarContainer(containerId)) {
      const containerType = CalendarContainerUtils.parseContainerType(containerId)
      
      switch (containerType) {
        case 'year':
          return CALENDAR_VIEW_SORT_KEYS.YEAR_GOALS
        case 'month':
          return CALENDAR_VIEW_SORT_KEYS.MONTH_GOALS
        case 'day':
          return CALENDAR_VIEW_SORT_KEYS.DAY_DEFAULT
        case 'week':
          return CALENDAR_VIEW_SORT_KEYS.WEEK_DEFAULT
        default:
          return null
      }
    }
    
    // 兼容旧格式
    if (containerId.startsWith('year-')) {
      return CALENDAR_VIEW_SORT_KEYS.YEAR_GOALS
    } else if (containerId.startsWith('month-')) {
      return CALENDAR_VIEW_SORT_KEYS.MONTH_GOALS
    } else if (containerId.startsWith('day-')) {
      return CALENDAR_VIEW_SORT_KEYS.DAY_DEFAULT
    } else if (containerId.startsWith('week-')) {
      return CALENDAR_VIEW_SORT_KEYS.WEEK_DEFAULT
    }
    
    return null
  }
  
  /**
   * 获取容器的排序状态
   * 
   * 优先级：
   * 1. 固定容器 -> ViewSortStates.calendarView
   * 2. 动态容器 -> ContainerSortStates（存在）
   * 3. 动态容器 -> ViewSortStates.calendarView的默认值（不存在）
   */
  static getContainerSortState(
    containerId: string,
    viewSortStates: ViewSortStates,
    containerSortStates: ContainerSortStates
  ): { type: SortType; direction: SortDirection } {
    
    if (this.isFixedContainer(containerId)) {
      // 固定容器：直接从ViewSortStates获取
      const viewKey = this.mapContainerToViewKey(containerId)
      if (viewKey) {
        return viewSortStates.calendarView[viewKey]
      }
    } else if (this.isDynamicContainer(containerId)) {
      // 动态容器：优先从ContainerSortStates获取，否则使用默认值
      if (containerSortStates[containerId]) {
        return containerSortStates[containerId]
      }
      
      // 使用默认值 - 兼容新旧格式
      let containerType: string | null = null
      
      if (CalendarContainerUtils.isCalendarContainer(containerId)) {
        containerType = CalendarContainerUtils.parseContainerType(containerId)
      } else if (containerId.startsWith('day-')) {
        containerType = 'day'
      } else if (containerId.startsWith('week-')) {
        containerType = 'week'
      }
      
      if (containerType === 'day') {
        return viewSortStates.calendarView.dayDefault
      } else if (containerType === 'week') {
        return viewSortStates.calendarView.weekDefault
      }
    }
    
    // 兜底默认值
    return { type: 'createdAt', direction: 'asc' }
  }
  
  /**
   * 更新容器的排序状态
   * 
   * 逻辑：
   * 1. 固定容器 -> 更新ViewSortStates
   * 2. 动态容器 -> 更新ContainerSortStates
   */
  static shouldUpdateViewSortStates(containerId: string): boolean {
    return this.isFixedContainer(containerId)
  }
  
  static shouldUpdateContainerSortStates(containerId: string): boolean {
    return this.isDynamicContainer(containerId)
  }
  
  /**
   * 生成Calendar统一的排序更新回调
   */
  static createCalendarSortHandler(
    viewSortStates: ViewSortStates,
    containerSortStates: ContainerSortStates,
    updateViewSort: (viewName: keyof ViewSortStates, columnName: string, sortType: SortType, direction: SortDirection) => void,
    updateContainerSort: (containerId: string, sortType: SortType, direction: SortDirection) => void
  ) {
    return (containerId: string, sortType: SortType, direction: SortDirection) => {
      console.log('📊 CalendarSortUtils: 统一排序处理', { 
        containerId, 
        sortType, 
        direction,
        isFixed: this.isFixedContainer(containerId),
        isDynamic: this.isDynamicContainer(containerId)
      })
      
      if (this.shouldUpdateViewSortStates(containerId)) {
        // 固定容器：更新ViewSortStates
        const viewKey = this.mapContainerToViewKey(containerId)
        if (viewKey) {
          console.log('📊 CalendarSortUtils: 更新ViewSortStates', { viewKey, sortType, direction })
          updateViewSort('calendarView', viewKey, sortType, direction)
        }
      } else if (this.shouldUpdateContainerSortStates(containerId)) {
        // 动态容器：更新ContainerSortStates
        console.log('📊 CalendarSortUtils: 更新ContainerSortStates', { containerId, sortType, direction })
        updateContainerSort(containerId, sortType, direction)
      } else {
        console.warn('📊 CalendarSortUtils: 未知的容器类型', { containerId })
      }
    }
  }
  
  /**
   * 批量获取多个容器的排序状态
   */
  static getBatchSortStates(
    containerIds: string[],
    viewSortStates: ViewSortStates,
    containerSortStates: ContainerSortStates
  ): Record<string, { type: SortType; direction: SortDirection }> {
    const result: Record<string, { type: SortType; direction: SortDirection }> = {}
    
    containerIds.forEach(containerId => {
      result[containerId] = this.getContainerSortState(containerId, viewSortStates, containerSortStates)
    })
    
    return result
  }
}

/**
 * 类型定义导入
 */
import type { ViewSortStates, ContainerSortStates } from '../contexts/SettingsContext'

/**
 * 默认导出工具类
 */
export default CalendarSortUtils