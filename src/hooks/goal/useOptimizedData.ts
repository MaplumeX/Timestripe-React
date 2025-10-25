/**
 * Hook：useOptimizedData
 * 职责：对 DataContext 进行增强，提供轻量的乐观更新包装与批量更新入口，同时聚合选择器与集合更新器。
 * 设计：
 * - 覆盖：用 optimizedUpdateGoal/optimizedDeleteGoal 覆盖原方法；
 * - 聚合：暴露 goalSelectors 与 goalUpdaters，便于组合使用；
 * - 回滚：当前仅记录错误并抛出，未做状态回滚（按需扩展）。
 * 返回：
 * - 透传 DataContext 其它字段 + 覆盖的更新方法 + 扩展能力（batchUpdateGoals/goalSelectors/goalUpdaters）。
 */
import { useCallback } from 'react'
import { useData } from '../../contexts/DataContext'
import { Goal } from '../../types'
import { useOptimizedGoalUpdates, useGoalSelectors } from './useOptimizedUpdates'

export const useOptimizedData = () => {
  const originalDataContext = useData()
  const goalUpdaters = useOptimizedGoalUpdates()
  const goalSelectors = useGoalSelectors(originalDataContext.goals)

  const optimizedUpdateGoal = useCallback(async (id: string, updates: Partial<Goal>) => {
    try {
      const existingGoal = originalDataContext.goals.find(t => t.id === id)
      if (existingGoal) {
        
      }

      await originalDataContext.updateGoal(id, updates)
    } catch (error) {
      console.error('Optimistic update failed, reverting:', error)
      throw error
    }
  }, [originalDataContext])

  const optimizedDeleteGoal = useCallback(async (id: string) => {
    try {
      await originalDataContext.deleteGoal(id)
    } catch (error) {
      console.error('Optimistic delete failed, reverting:', error)
      throw error
    }
  }, [originalDataContext])

  const batchUpdateGoals = useCallback(async (updates: Array<{ id: string; updates: Partial<Goal> }>) => {
    try {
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
    ...originalDataContext,
    updateGoal: optimizedUpdateGoal,
    deleteGoal: optimizedDeleteGoal,
    batchUpdateGoals,
    goalSelectors,
    goalUpdaters
  }
}
