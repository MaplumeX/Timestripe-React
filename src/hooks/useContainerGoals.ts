import { useMemo } from 'react'
import { Goal, SortDirection } from '../types'
import { matchesTimeContext } from '../utils/goalTimeUtils'
import { sortGoalsByField, SortType } from '../utils/goalSorting'
import { useSettings } from '../contexts/SettingsContext'
import { applyGoalFilters } from '../utils/goalFilters'

interface TimeSlice {
  id: string
  containerId: string
  date: Date
  label: string
  isToday?: boolean
  isCurrentYear?: boolean
}

interface SortState {
  type: SortType
  direction: SortDirection
}

interface UseContainerGoalsProps {
  // 基础目标数据 - 支持多个目标源
  goalSources: {
    baseGoals: Goal[]
    contextGoals?: Goal[]
  }
  
  // 时间片配置
  timeSlices: TimeSlice[]
  contextColumn?: TimeSlice
  
  // 排序状态
  sortStates: Record<string, SortState>
  
  // 视图配置
  viewType: 'days' | 'weeks' | 'months' | 'years' | 'dashboard'
  timeContext: 'day' | 'week' | 'month' | 'year'
  contextType?: 'day' | 'week' | 'month' | 'year'
}

export const useContainerGoals = ({
  goalSources,
  timeSlices,
  contextColumn,
  sortStates,
  viewType,
  timeContext,
  contextType
}: UseContainerGoalsProps): Record<string, Goal[]> => {
  const { goalFilters } = useSettings()
  return useMemo(() => {
    const goals: Record<string, Goal[]> = {}
    
    // 处理时间片目标
    timeSlices.forEach((slice, index) => {
      // 过滤匹配时间上下文的目标
      const filteredGoals = goalSources.baseGoals
        .filter(goal => !goal.parentId && matchesTimeContext(goal, slice.date, timeContext))
        // 应用全局筛选（颜色/完成状态）
        .filter(g => applyGoalFilters([g], goalFilters).length > 0)
      
      // 获取对应列的排序配置
      let sortConfig: SortState
      if (viewType === 'dashboard') {
        // Dashboard模式：根据时间片ID获取排序配置
        const columnKey = slice.id // 'day', 'week', 'month', 'year'
        sortConfig = sortStates[columnKey] || { type: 'createdAt', direction: 'desc' }
      } else {
        // View模式：根据视图类型和列索引生成键名
        const columnKey = `${timeContext}${index}`
        sortConfig = sortStates[columnKey] || { type: 'createdAt', direction: 'desc' }
      }
      
      // 应用排序
      const sortedGoals = sortGoalsByField(filteredGoals, sortConfig.type, sortConfig.direction)
      goals[slice.containerId] = sortedGoals
    })
    
    // 处理上下文列目标（如果存在）
    if (contextColumn && goalSources.contextGoals && contextType) {
      const filteredContextGoals = goalSources.contextGoals
        .filter(goal => !goal.parentId && matchesTimeContext(goal, contextColumn.date, contextType))
        // 应用全局筛选
        .filter(g => applyGoalFilters([g], goalFilters).length > 0)
      
      // 获取上下文列的排序配置
      let contextSortConfig: SortState
      if (viewType === 'dashboard') {
        // Dashboard通常没有上下文列
        contextSortConfig = sortStates.context || { type: 'createdAt', direction: 'desc' }
      } else {
        const contextKey = getContextColumnKey(viewType)
        contextSortConfig = sortStates[contextKey] || { type: 'createdAt', direction: 'desc' }
      }
      
      const sortedContextGoals = sortGoalsByField(filteredContextGoals, contextSortConfig.type, contextSortConfig.direction)
      goals[contextColumn.containerId] = sortedContextGoals
    }
    
    return goals
  }, [
    goalSources.baseGoals,
    goalSources.contextGoals,
    timeSlices,
    contextColumn,
    sortStates,
    viewType,
    timeContext,
    contextType,
    goalFilters
  ])
}

// 辅助函数：根据视图类型获取上下文列的键名
function getContextColumnKey(viewType: string): string {
  switch (viewType) {
    case 'days': return 'weekContext'
    case 'weeks': return 'monthContext'
    case 'months': return 'yearContext'
    default: return 'context'
  }
}
