import { useCallback } from 'react'
import { Task } from '../types'
import { SortType, SortDirection } from '../utils/taskSorting'

interface UseCalendarSortHandlingProps {
  containerTasks: Record<string, Task[]>
  updateTask: (id: string, updates: Partial<Task>) => Promise<void>
  refreshData: () => Promise<void>
  // Calendar的排序更新函数
  updateSort: (containerId: string, sortType: SortType, direction: SortDirection) => void
  // 视图名称（用于日志）
  viewName?: string
}

interface UseCalendarSortHandlingReturn {
  handleSortChange: (containerId: string, sortType: SortType, direction: SortDirection) => Promise<void>
}

/**
 * Calendar专用排序处理Hook - 基于Horizons架构
 * 
 * 设计目标：
 * - 基于useHorizonsSortHandling的核心逻辑
 * - 适配Calendar的容器ID结构
 * - 提供与Horizons一致的排序处理接口
 * - 统一的自定义排序处理逻辑
 * 
 * 架构对齐：
 * - 复用Horizons的排序处理模式
 * - 统一的customOrder字段管理
 * - 标准化的错误处理和日志
 * - 与Horizons Hook接口保持一致
 */
export const useCalendarSortHandling = ({
  containerTasks,
  updateTask,
  refreshData,
  updateSort,
  viewName = 'Calendar'
}: UseCalendarSortHandlingProps): UseCalendarSortHandlingReturn => {

  // Calendar风格的排序处理函数 - 基于Horizons逻辑
  const handleSortChange = useCallback(async (
    containerId: string, 
    sortType: SortType, 
    direction: SortDirection = 'asc'
  ) => {
    // 立即更新排序状态显示（包括自定义排序的方向）
    updateSort(containerId, sortType, direction)
    
    // 特殊处理自定义排序：先为当前顺序设置customOrder，保持视觉顺序不变
    if (sortType === 'custom') {
      const currentTasks = containerTasks[containerId] || []
      
      if (currentTasks.length > 0) {
        console.log(`🎯 ${viewName}: 切换到自定义排序模式 - 容器: ${containerId}`)
        
        try {
          // 为当前显示顺序的任务批量设置customOrder
          const updatePromises = currentTasks.map((task: Task, index: number) => 
            updateTask(task.id, {
              customOrder: (index + 1) * 100,  // 100, 200, 300...
              updatedAt: new Date()
            })
          )
          
          await Promise.all(updatePromises)
          console.log(`✅ ${viewName}: 自定义排序字段设置完成 - 容器: ${containerId}`)
          
          // 刷新数据以反映customOrder的更改
          await refreshData()
        } catch (error) {
          console.error(`❌ ${viewName}: 设置自定义排序失败 - 容器: ${containerId}`, error)
          return // 失败时不切换排序状态
        }
      }
      
      // 自定义排序已处理完毕，不需要再做其他处理
      return
    }
    
    // 非自定义排序的处理
    console.log(`🔄 ${viewName}: 切换到${sortType}排序模式 - 容器: ${containerId}，方向: ${direction}`)
  }, [containerTasks, updateTask, refreshData, updateSort, viewName])

  return {
    handleSortChange
  }
}