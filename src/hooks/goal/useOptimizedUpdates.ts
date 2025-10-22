import { useCallback, useMemo, useState, useEffect } from 'react'
import { Goal } from '../../types'

// 优化的目标更新工具函数
export const useOptimizedGoalUpdates = () => {
  // 增量更新目标列表
  const updateGoalInList = useCallback((goals: Goal[], updatedGoal: Goal): Goal[] => {
    return goals.map(goal => 
      goal.id === updatedGoal.id ? updatedGoal : goal
    )
  }, [])

  // 从目标列表中移除目标
  const removeGoalFromList = useCallback((goals: Goal[], goalId: string): Goal[] => {
    return goals.filter(goal => goal.id !== goalId)
  }, [])

  // 向目标列表添加新目标
  const addGoalToList = useCallback((goals: Goal[], newGoal: Goal): Goal[] => {
    // 检查目标是否已存在，避免重复
    const existingIndex = goals.findIndex(t => t.id === newGoal.id)
    if (existingIndex >= 0) {
      return updateGoalInList(goals, newGoal)
    }
    return [...goals, newGoal]
  }, [updateGoalInList])

  // 批量更新目标列表
  const batchUpdateGoals = useCallback((goals: Goal[], updates: Goal[]): Goal[] => {
    const goalMap = new Map(goals.map(goal => [goal.id, goal]))
    
    updates.forEach(updatedGoal => {
      goalMap.set(updatedGoal.id, updatedGoal)
    })
    
    return Array.from(goalMap.values())
  }, [])

  return {
    updateGoalInList,
    removeGoalFromList,
    addGoalToList,
    batchUpdateGoals
  }
}

// 优化的目标过滤器
export const useGoalFilters = () => {
  // 根据horizon过滤目标
  const filterByHorizon = useCallback((goals: Goal[], horizon: Goal['horizon']): Goal[] => {
    return goals.filter(goal => goal.horizon === horizon)
  }, [])

  // 获取根目标（没有parent的目标）
  const getRootGoals = useCallback((goals: Goal[]): Goal[] => {
    return goals.filter(goal => !goal.parentId)
  }, [])

  // 获取特定父目标的子目标
  const getChildGoalsById = useCallback((goals: Goal[], parentId: string): Goal[] => {
    return goals.filter(goal => goal.parentId === parentId)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
  }, [])

  return {
    filterByHorizon,
    getRootGoals,
    getChildGoalsById
  }
}

// Memoized selectors
export const useGoalSelectors = (goals: Goal[]) => {
  // 按horizon分组的目标
  const goalsByHorizon = useMemo(() => ({
    days: goals.filter(goal => goal.horizon === 'days'),
    weeks: goals.filter(goal => goal.horizon === 'weeks'),
    months: goals.filter(goal => goal.horizon === 'months'),
    years: goals.filter(goal => goal.horizon === 'years'),
    hours: goals.filter(goal => goal.horizon === 'hours')
  }), [goals])

  // 根目标映射
  const rootGoalsByHorizon = useMemo(() => ({
    days: goals.filter(goal => goal.horizon === 'days' && !goal.parentId),
    weeks: goals.filter(goal => goal.horizon === 'weeks' && !goal.parentId),
    months: goals.filter(goal => goal.horizon === 'months' && !goal.parentId),
    years: goals.filter(goal => goal.horizon === 'years' && !goal.parentId),
    hours: goals.filter(goal => goal.horizon === 'hours' && !goal.parentId)
  }), [goals])

  // 目标统计
  const goalStats = useMemo(() => {
    const total = goals.length
    const completed = goals.filter(goal => goal.completed).length
    const pending = total - completed
    const rootGoals = goals.filter(goal => !goal.parentId).length
    
    return { total, completed, pending, rootGoals }
  }, [goals])

  return {
    goalsByHorizon,
    rootGoalsByHorizon,
    goalStats
  }
}

// 防抖hook用于批量更新
export const useDebouncedUpdates = () => {
  const [pendingUpdates, setPendingUpdates] = useState<Map<string, Partial<Goal>>>(new Map())
  const [updateTimeout, setUpdateTimeout] = useState<ReturnType<typeof setTimeout> | null>(null)

  const queueUpdate = useCallback((goalId: string, updates: Partial<Goal>) => {
    setPendingUpdates(prev => {
      const newMap = new Map(prev)
      const existingUpdates = newMap.get(goalId) || {}
      newMap.set(goalId, { ...existingUpdates, ...updates })
      return newMap
    })

    // 清除现有的定时器
    if (updateTimeout) {
      clearTimeout(updateTimeout)
    }

    // 设置新的定时器，300ms后执行批量更新
    const timeoutId = setTimeout(() => {
      // 这里会触发实际的批量更新
      setPendingUpdates(new Map())
      setUpdateTimeout(null)
    }, 300)

    setUpdateTimeout(timeoutId)
  }, [updateTimeout])

  useEffect(() => {
    return () => {
      if (updateTimeout) {
        clearTimeout(updateTimeout)
      }
    }
  }, [updateTimeout])

  return {
    queueUpdate,
    pendingUpdates,
    hasPendingUpdates: pendingUpdates.size > 0
  }
}
