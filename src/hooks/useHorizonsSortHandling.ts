import { useCallback } from 'react'
import { Task } from '../types'
import { SortType, SortDirection } from '../utils/taskSorting'

interface UseHorizonsSortHandlingProps {
  previewContainerTasks: Record<string, Task[]>
  updateTask: (id: string, updates: Partial<Task>) => Promise<void>
  refreshData: () => Promise<void>
  // HorizonsDashboard方式的排序更新函数（修复：支持direction参数）
  updateSort: (columnType: string, sortType: SortType, direction: SortDirection) => void
  // 获取容器ID的函数
  getContainerIdForColumn: (columnType: string) => string
  // 视图名称（用于日志）
  viewName: string
}

export const useHorizonsSortHandling = ({
  previewContainerTasks,
  updateTask,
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
      const currentTasks = previewContainerTasks[containerKey] || []
      
      if (currentTasks.length > 0) {
        console.log(`${viewName}: 切换到自定义排序，为${columnType}列的${currentTasks.length}个任务设置customOrder`)
        
        try {
          // 为当前显示顺序的任务批量设置customOrder
          const updatePromises = currentTasks.map((task: Task, index: number) => 
            updateTask(task.id, {
              customOrder: (index + 1) * 100,  // 100, 200, 300...
              updatedAt: new Date()
            })
          )
          
          await Promise.all(updatePromises)
          console.log(`${viewName}: ${columnType}列自定义排序字段设置完成`)
          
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
  }, [previewContainerTasks, updateTask, refreshData, updateSort, getContainerIdForColumn, viewName])

  return {
    handleSortChange
  }
}