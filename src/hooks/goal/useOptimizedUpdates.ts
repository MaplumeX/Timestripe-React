/**
 * Hook 集：useOptimizedGoalUpdates / useGoalFilters / useGoalSelectors / useDebouncedUpdates
 * 职责：提供本地集合更新器、过滤与选择器统计，以及去抖更新队列工具。
 * 设计：
 * - 更新器：add/remove/update/batchUpdate 纯函数，保持引用稳定；
 * - 过滤器：按 horizon/parentId 过滤与排序；
 * - 选择器：构建 horizon 映射与简单统计；
 * - 去抖：合并更新至 Map，300ms 后清空并暴露 hasPendingUpdates。
 */
import { useCallback, useMemo, useState, useEffect } from 'react'
import { Goal } from '../../types'

export const useOptimizedGoalUpdates = () => {
  const updateGoalInList = useCallback((goals: Goal[], updatedGoal: Goal): Goal[] => {
    return goals.map(goal => 
      goal.id === updatedGoal.id ? updatedGoal : goal
    )
  }, [])

  const removeGoalFromList = useCallback((goals: Goal[], goalId: string): Goal[] => {
    return goals.filter(goal => goal.id !== goalId)
  }, [])

  const addGoalToList = useCallback((goals: Goal[], newGoal: Goal): Goal[] => {
    const existingIndex = goals.findIndex(t => t.id === newGoal.id)
    if (existingIndex >= 0) {
      return updateGoalInList(goals, newGoal)
    }
    return [...goals, newGoal]
  }, [updateGoalInList])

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

export const useGoalFilters = () => {
  const filterByHorizon = useCallback((goals: Goal[], horizon: Goal['horizon']): Goal[] => {
    return goals.filter(goal => goal.horizon === horizon)
  }, [])

  const getRootGoals = useCallback((goals: Goal[]): Goal[] => {
    return goals.filter(goal => !goal.parentId)
  }, [])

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

export const useGoalSelectors = (goals: Goal[]) => {
  const goalsByHorizon = useMemo(() => ({
    days: goals.filter(goal => goal.horizon === 'days'),
    weeks: goals.filter(goal => goal.horizon === 'weeks'),
    months: goals.filter(goal => goal.horizon === 'months'),
    years: goals.filter(goal => goal.horizon === 'years'),
    hours: goals.filter(goal => goal.horizon === 'hours')
  }), [goals])

  const rootGoalsByHorizon = useMemo(() => ({
    days: goals.filter(goal => goal.horizon === 'days' && !goal.parentId),
    weeks: goals.filter(goal => goal.horizon === 'weeks' && !goal.parentId),
    months: goals.filter(goal => goal.horizon === 'months' && !goal.parentId),
    years: goals.filter(goal => goal.horizon === 'years' && !goal.parentId),
    hours: goals.filter(goal => goal.horizon === 'hours' && !goal.parentId)
  }), [goals])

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
    if (updateTimeout) {
      clearTimeout(updateTimeout)
    }
    const timeoutId = setTimeout(() => {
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
