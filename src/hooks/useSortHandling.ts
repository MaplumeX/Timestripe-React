import { useCallback } from 'react'
import { useData } from '../contexts/DataContext'
import { Task, SortType, SortDirection } from '../types'

/**
 * 统一排序处理Hook
 * 
 * 为Calendar模块的各个组件提供一致的排序操作接口
 * 支持自定义排序的完整处理流程
 */
interface UseSortHandlingParams {
  tasks: Task[]
  onSortChange?: (sortType: SortType, direction: SortDirection) => void
}

interface UseSortHandlingReturn {
  handleSortChange: (sortType: SortType, direction: SortDirection) => void
}

export const useSortHandling = ({
  tasks,
  onSortChange
}: UseSortHandlingParams): UseSortHandlingReturn => {
  const { updateTask, refreshData } = useData()

  /**
   * 统一的排序处理逻辑
   * 与CalendarDataProvider保持完全一致的处理逻辑
   */
  const handleSortChange = useCallback(async (sortType: SortType, direction: SortDirection) => {
    // 对于自定义排序，需要先设置 customOrder 字段
    if (sortType === 'custom') {
      const updatePromises = tasks.map((task, index) => 
        updateTask(task.id, {
          customOrder: (index + 1) * 100,  // 100, 200, 300...
          updatedAt: new Date()
        })
      )
      
      try {
        await Promise.all(updatePromises)
        await refreshData()
        onSortChange?.(sortType, direction)
      } catch (error) {
        console.error('设置自定义排序失败:', error)
        // TODO: 考虑添加用户友好的错误提示，如Toast通知
        // 保持当前排序状态，不更新为custom
      }
    } else {
      // 普通排序直接回调
      onSortChange?.(sortType, direction)
    }
  }, [tasks, updateTask, refreshData, onSortChange])

  return {
    handleSortChange
  }
}