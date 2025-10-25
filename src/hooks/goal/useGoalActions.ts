/**
 * Hook：useGoalActions
 * 职责：封装对单个目标的写操作（完成切换、标题/描述/背景色更新、批量更新、删除）。
 * 设计：
 * - 数据来源：依赖 DataContext 提供的 updateGoal/deleteGoal；
 * - 状态同步：完成后调用 onGoalUpdated 通知上层刷新；删除时清理折叠状态；
 * - 错误处理：捕获异常并向上抛出，统一在调用层决定反馈；
 * 返回：
 * - toggleComplete/updateTitle/updateDescription/updateBackgroundColor/updateBatch/deleteCurrentGoal；
 * 性能：
 * - useCallback 包裹，稳定函数引用，减少子组件重渲染。
 */
import { useCallback } from 'react'
import { useData } from '../../contexts/DataContext'
import { Goal } from '../../types'
import { useGoalCollapseState } from './useGoalCollapseState'

/**
 * useGoalActions 入参
 * @property goal 目标实体
 * @property onGoalUpdated 变更提交后用于通知上层的回调
 */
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
