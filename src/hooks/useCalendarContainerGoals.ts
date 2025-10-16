import { useMemo } from 'react'
import { useData } from '../contexts/DataContext'
import { Goal, SortType, SortDirection } from '../types'
import { sortGoalsByField } from '../utils/goalSorting'
import { useCalendarGoals } from './useCalendarGoals'
import { matchesTimeContext } from '../utils/goalTimeUtils'
import { useSettings } from '../contexts/SettingsContext'
import { applyGoalFilters } from '../utils/goalFilters'

interface SortState {
  type: SortType
  direction: SortDirection
}

interface UseCalendarContainerGoalsParams {
  year: number
  month: number
  selectedDate: Date
  // 排序状态 - 简化为单一状态源
  sortStates: Record<string, SortState>
}

interface UseCalendarContainerGoalsReturn {
  // 统一的容器目标数据
  containerGoals: Record<string, Goal[]>
  
  // 容器ID配置
  containerIds: {
    year: string
    month: string
    [key: string]: string  // 日历网格的动态容器ID
  }
  
  // 加载状态
  isLoading: boolean
  error: string | null
}

/**
 * Calendar专用容器目标管理Hook - 基于Horizons架构
 * 
 * 设计目标：
 * - 基于useContainerGoals的核心逻辑，适配Calendar特有需求
 * - 统一管理年度目标、月度目标和日历网格目标
 * - 简化状态管理，移除双重状态复杂性
 * - 提供标准化的容器目标接口
 * 
 * 架构改进：
 * - 单一Hook替代CalendarDataProvider的复杂逻辑
 * - 复用Horizons的数据处理模式
 * - 标准化容器ID生成和管理
 * - 统一排序状态应用
 */
export const useCalendarContainerGoals = ({
  year,
  month,
  selectedDate,
  sortStates
}: UseCalendarContainerGoalsParams): UseCalendarContainerGoalsReturn => {
  
  const { yearGoals, monthGoals, dayGoals, weekGoals } = useData()
  const { goalFilters } = useSettings()
  
  // 生成容器IDs - 内联简化的ID生成逻辑
  const containerIds = useMemo(() => ({
    year: `calendar-year-${year}`,
    month: `calendar-month-${year}-${month + 1}` // month是0-based，转换为1-based
  }), [year, month])
  
  // 获取日历网格的目标数据 - 复用现有Hook
  const { containerGoals: calendarGridGoals } = useCalendarGoals({
    year,
    month, 
    dayGoals,
    weekGoals
  })
  
  // 统一处理所有容器目标 - 简化后的逻辑
  const containerGoals = useMemo(() => {
    const goals: Record<string, Goal[]> = {}
    
    // 1. 年度目标目标处理
    const yearGoalsFiltered = yearGoals
      .filter(goal => !goal.parentId && matchesTimeContext(goal, new Date(year, 0, 1), 'year'))
      .filter(g => applyGoalFilters([g], goalFilters).length > 0)
    const yearSortState = sortStates[containerIds.year] || { type: 'createdAt', direction: 'asc' }
    goals[containerIds.year] = sortGoalsByField(
      yearGoalsFiltered, 
      yearSortState.type, 
      yearSortState.direction
    )
    
    // 2. 月度目标目标处理  
    const monthGoalsFiltered = monthGoals
      .filter(goal => !goal.parentId && matchesTimeContext(goal, new Date(year, month, 1), 'month'))
      .filter(g => applyGoalFilters([g], goalFilters).length > 0)
    const monthSortState = sortStates[containerIds.month] || { type: 'createdAt', direction: 'asc' }
    goals[containerIds.month] = sortGoalsByField(
      monthGoalsFiltered, 
      monthSortState.type, 
      monthSortState.direction
    )
    
    // 3. 日历网格目标处理 - 应用排序状态
    Object.keys(calendarGridGoals).forEach(containerId => {
      const gridGoals = (calendarGridGoals[containerId] || []).filter(g => applyGoalFilters([g], goalFilters).length > 0)
      const gridSortState = sortStates[containerId] || { type: 'createdAt', direction: 'asc' }
      
      goals[containerId] = sortGoalsByField(
        gridGoals,
        gridSortState.type,
        gridSortState.direction
      )
    })
    
    return goals
  }, [
    yearGoals, 
    monthGoals, 
    year, 
    month, 
    containerIds, 
    sortStates, 
    calendarGridGoals,
    goalFilters
  ])
  
  return {
    containerGoals,
    containerIds: {
      year: containerIds.year,
      month: containerIds.month,
      ...Object.keys(calendarGridGoals).reduce((acc, key) => {
        acc[key] = key
        return acc
      }, {} as Record<string, string>)
    },
    isLoading: false, // TODO: 实际加载状态管理
    error: null // TODO: 实际错误状态管理
  }
}
