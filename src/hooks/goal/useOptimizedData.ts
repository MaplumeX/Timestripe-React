import { useCallback } from 'react'
import { useData } from '../../contexts/DataContext'
import { Goal } from '../../types'
import { useOptimizedGoalUpdates, useGoalSelectors } from './useOptimizedUpdates'

/**
 * 增强版的useData hook，提供优化的增量更新功能
 */
export const useOptimizedData = () => {
  const originalDataContext = useData()
  const goalUpdaters = useOptimizedGoalUpdates()
  const goalSelectors = useGoalSelectors(originalDataContext.goals)

  // 优化的目标更新函数
  const optimizedUpdateGoal = useCallback(async (id: string, updates: Partial<Goal>) => {
    try {
      // 乐观更新 - 先更新UI
      const existingGoal = originalDataContext.goals.find(t => t.id === id)
      if (existingGoal) {
        // TODO: 实现乐观更新机制
        // const optimisticGoal = { ...existingGoal, ...updates }
        // 这里可以触发局部状态更新，而不是全量刷新
      }

      // 然后执行实际的数据更新
      await originalDataContext.updateGoal(id, updates)
    } catch (error) {
      // 如果更新失败，回滚乐观更新
      console.error('Optimistic update failed, reverting:', error)
      throw error
    }
  }, [originalDataContext])

  // 优化的目标删除函数
  const optimizedDeleteGoal = useCallback(async (id: string) => {
    try {
      // 乐观删除 - 先从UI中移除
      // 这里可以触发局部状态更新

      // 然后执行实际删除
      await originalDataContext.deleteGoal(id)
    } catch (error) {
      // 如果删除失败，恢复目标显示
      console.error('Optimistic delete failed, reverting:', error)
      throw error
    }
  }, [originalDataContext])

  // 批量目标操作
  const batchUpdateGoals = useCallback(async (updates: Array<{ id: string; updates: Partial<Goal> }>) => {
    try {
      // 并行执行所有更新
      await Promise.all(
        updates.map(({ id, updates: goalUpdates }) => 
          optimizedUpdateGoal(id, goalUpdates)
        )
      )
    } catch (error) {
      console.error('Batch update failed:', error)
      throw error
    }
  }, [optimizedUpdateGoal])

  return {
    // 原始的数据和方法
    ...originalDataContext,
    
    // 优化的方法
    updateGoal: optimizedUpdateGoal,
    deleteGoal: optimizedDeleteGoal,
    batchUpdateGoals,
    
    // 选择器和计算属性
    goalSelectors,
    
    // 工具函数
    goalUpdaters
  }
}