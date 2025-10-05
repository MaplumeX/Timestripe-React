import { useCallback } from 'react'
import { Goal } from '../types'
import { SortType, SortDirection } from '../utils/goalSorting'

interface UseHorizonsSortHandlingProps {
  previewContainerGoals: Record<string, Goal[]>
  updateGoal: (id: string, updates: Partial<Goal>) => Promise<void>
  refreshData: () => Promise<void>
  // HorizonsDashboard方式的排序更新函数（修复：支持direction参数）
  updateSort: (columnType: string, sortType: SortType, direction: SortDirection) => void
  // 获取容器ID的函数
  getContainerIdForColumn: (columnType: string) => string
  // 视图名称（用于日志）
  viewName: string
}

export const useHorizonsSortHandling = ({
  previewContainerGoals,
  updateGoal,
  refreshData,
  updateSort,
  getContainerIdForColumn,
  viewName
}: UseHorizonsSortHandlingProps) => {

  // HorizonsDashboard风格的排序处理函数（修复：支持完整的sortType和direction参数）
  const handleSortChange = useCallback(async (columnType: string, sortType: SortType, direction: SortDirection = 'asc') => {
    // 始终更新排序状态显示（包括自定义排序的方向）
    updateSort(columnType, sortType, direction)
    
    // 特殊处理自定义排序：先为当前顺序设置customOrder，保持视觉顺序不变
    if (sortType === 'custom') {
      const containerKey = getContainerIdForColumn(columnType)
      const currentGoals = previewContainerGoals[containerKey] || []
      
      if (currentGoals.length > 0) {
        
        try {
          // 为当前显示顺序的目标批量设置customOrder
          const updatePromises = currentGoals.map((goal: Goal, index: number) => 
            updateGoal(goal.id, {
              customOrder: (index + 1) * 100,  // 100, 200, 300...
              updatedAt: new Date()
            })
          )
          
          await Promise.all(updatePromises)
          // 自定义排序字段设置完成
          
          // 刷新数据以反映customOrder的更改
          await refreshData()
        } catch (error) {
          console.error(`${viewName}: 设置自定义排序失败:`, error)
          return // 失败时不切换排序状态
        }
      }
      
      // 自定义排序已处理完毕，不需要再做其他处理
      return
    }
  }, [previewContainerGoals, updateGoal, refreshData, updateSort, getContainerIdForColumn, viewName])

  return {
    handleSortChange
  }
}