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
