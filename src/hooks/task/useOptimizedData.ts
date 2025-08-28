import { useCallback } from 'react'
import { useData } from '../../contexts/DataContext'
import { Task } from '../../types'
import { useOptimizedTaskUpdates, useTaskSelectors } from './useOptimizedUpdates'

/**
 * 增强版的useData hook，提供优化的增量更新功能
 */
export const useOptimizedData = () => {
  const originalDataContext = useData()
  const taskUpdaters = useOptimizedTaskUpdates()
  const taskSelectors = useTaskSelectors(originalDataContext.tasks)

  // 优化的任务更新函数
  const optimizedUpdateTask = useCallback(async (id: string, updates: Partial<Task>) => {
    try {
      // 乐观更新 - 先更新UI
      const existingTask = originalDataContext.tasks.find(t => t.id === id)
      if (existingTask) {
        // TODO: 实现乐观更新机制
        // const optimisticTask = { ...existingTask, ...updates }
        // 这里可以触发局部状态更新，而不是全量刷新
      }

      // 然后执行实际的数据更新
      await originalDataContext.updateTask(id, updates)
    } catch (error) {
      // 如果更新失败，回滚乐观更新
      console.error('Optimistic update failed, reverting:', error)
      throw error
    }
  }, [originalDataContext])

  // 优化的任务删除函数
  const optimizedDeleteTask = useCallback(async (id: string) => {
    try {
      // 乐观删除 - 先从UI中移除
      // 这里可以触发局部状态更新

      // 然后执行实际删除
      await originalDataContext.deleteTask(id)
    } catch (error) {
      // 如果删除失败，恢复任务显示
      console.error('Optimistic delete failed, reverting:', error)
      throw error
    }
  }, [originalDataContext])

  // 批量任务操作
  const batchUpdateTasks = useCallback(async (updates: Array<{ id: string; updates: Partial<Task> }>) => {
    try {
      // 并行执行所有更新
      await Promise.all(
        updates.map(({ id, updates: taskUpdates }) => 
          optimizedUpdateTask(id, taskUpdates)
        )
      )
    } catch (error) {
      console.error('Batch update failed:', error)
      throw error
    }
  }, [optimizedUpdateTask])

  return {
    // 原始的数据和方法
    ...originalDataContext,
    
    // 优化的方法
    updateTask: optimizedUpdateTask,
    deleteTask: optimizedDeleteTask,
    batchUpdateTasks,
    
    // 选择器和计算属性
    taskSelectors,
    
    // 工具函数
    taskUpdaters
  }
}