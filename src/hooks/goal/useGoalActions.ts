import { useCallback } from 'react'
import { useData } from '../../contexts/DataContext'
import { Goal } from '../../types'
import { useGoalCollapseState } from './useGoalCollapseState'

interface UseGoalActionsProps {
  goal: Goal
  onGoalUpdated?: () => void
}

export const useGoalActions = ({ goal, onGoalUpdated }: UseGoalActionsProps) => {
  const { updateGoal, deleteGoal } = useData()
  const { clearCollapseState } = useGoalCollapseState()

  const toggleComplete = useCallback(async () => {
    try {
      await updateGoal(goal.id, { completed: !goal.completed })
      onGoalUpdated?.()
    } catch (error) {
      console.error('Failed to toggle goal:', error)
      throw error
    }
  }, [goal.id, goal.completed, updateGoal, onGoalUpdated])

  const updateTitle = useCallback(async (title: string) => {
    try {
      await updateGoal(goal.id, { title: title.trim() })
      onGoalUpdated?.()
    } catch (error) {
      console.error('Failed to update goal title:', error)
      throw error
    }
  }, [goal.id, updateGoal, onGoalUpdated])

  const updateDescription = useCallback(async (description?: string) => {
    try {
      await updateGoal(goal.id, { 
        description: description?.trim() || undefined 
      })
      onGoalUpdated?.()
    } catch (error) {
      console.error('Failed to update goal description:', error)
      throw error
    }
  }, [goal.id, updateGoal, onGoalUpdated])

  const updateBackgroundColor = useCallback(async (backgroundColor?: string) => {
    try {
      await updateGoal(goal.id, { 
        backgroundColor: backgroundColor || undefined 
      })
      onGoalUpdated?.()
    } catch (error) {
      console.error('Failed to update goal background color:', error)
      throw error
    }
  }, [goal.id, updateGoal, onGoalUpdated])

  const updateBatch = useCallback(async (updates: Partial<Goal>) => {
    try {
      await updateGoal(goal.id, updates)
      onGoalUpdated?.()
    } catch (error) {
      console.error('Failed to batch update goal:', error)
      throw error
    }
  }, [goal.id, updateGoal, onGoalUpdated])

  const deleteCurrentGoal = useCallback(async () => {
    try {
      await deleteGoal(goal.id)
      // 清理目标的折叠状态
      clearCollapseState(goal.id)
      onGoalUpdated?.()
    } catch (error) {
      console.error('Failed to delete goal:', error)
      throw error
    }
  }, [goal.id, deleteGoal, clearCollapseState, onGoalUpdated])

  return {
    toggleComplete,
    updateTitle,
    updateDescription,
    updateBackgroundColor,
    updateBatch,
    deleteCurrentGoal
  }
}