/**
 * Hook：useGoalCache
 * 职责：提供基于 TTL 的目标数据缓存（单目标/子目标列表/根目标列表），带自动过期清理与统计。
 * 设计：
 * - 结构：useRef 持有 {goals, childGoals, rootGoals}；CacheEntry 包含 data/timestamp/ttl；
 * - 过期：定时器按 defaultTTL 轮询清理过期项；
 * - API：cache/get/invalidate/batchUpdate/clearAll/getCacheStats/cleanupExpiredEntries；
 * 参数：
 * - defaultTTL 默认存活时间（毫秒）。
 */
import { useCallback, useRef, useEffect } from 'react'
import { Goal } from '../../types'

interface CacheEntry<T> {
  data: T
  timestamp: number
  ttl: number
}

interface GoalCache {
  goals: Map<string, CacheEntry<Goal>>
  childGoals: Map<string, CacheEntry<Goal[]>>
  rootGoals: CacheEntry<Goal[]> | null
}

export const useGoalCache = (defaultTTL = 5000) => {
  const cacheRef = useRef<GoalCache>({
    goals: new Map(),
    childGoals: new Map(),
    rootGoals: null
  })

  const isExpired = useCallback((entry: CacheEntry<any>): boolean => {
    return Date.now() - entry.timestamp > entry.ttl
  }, [])

  const cleanupExpiredEntries = useCallback(() => {
    const cache = cacheRef.current
    for (const [key, entry] of cache.goals.entries()) {
      if (isExpired(entry)) {
        cache.goals.delete(key)
      }
    }
    for (const [key, entry] of cache.childGoals.entries()) {
      if (isExpired(entry)) {
        cache.childGoals.delete(key)
      }
    }
    if (cache.rootGoals && isExpired(cache.rootGoals)) {
      cache.rootGoals = null
    }
  }, [isExpired])

  useEffect(() => {
    const interval = setInterval(cleanupExpiredEntries, defaultTTL)
    return () => clearInterval(interval)
  }, [cleanupExpiredEntries, defaultTTL])

  const cacheGoal = useCallback((goal: Goal, ttl = defaultTTL) => {
    cacheRef.current.goals.set(goal.id, {
      data: goal,
      timestamp: Date.now(),
      ttl
    })
  }, [defaultTTL])

  const getCachedGoal = useCallback((goalId: string): Goal | null => {
    const entry = cacheRef.current.goals.get(goalId)
    if (!entry || isExpired(entry)) {
      cacheRef.current.goals.delete(goalId)
      return null
    }
    return entry.data
  }, [isExpired])

  const cacheChildGoals = useCallback((parentId: string, children: Goal[], ttl = defaultTTL) => {
    cacheRef.current.childGoals.set(parentId, {
      data: children,
      timestamp: Date.now(),
      ttl
    })
  }, [defaultTTL])

  const getCachedChildGoals = useCallback((parentId: string): Goal[] | null => {
    const entry = cacheRef.current.childGoals.get(parentId)
    if (!entry || isExpired(entry)) {
      cacheRef.current.childGoals.delete(parentId)
      return null
    }
    return entry.data
  }, [isExpired])

  const cacheRootGoals = useCallback((rootGoals: Goal[], ttl = defaultTTL) => {
    cacheRef.current.rootGoals = {
      data: rootGoals,
      timestamp: Date.now(),
      ttl
    }
  }, [defaultTTL])

  const getCachedRootGoals = useCallback((): Goal[] | null => {
    const entry = cacheRef.current.rootGoals
    if (!entry || isExpired(entry)) {
      cacheRef.current.rootGoals = null
      return null
    }
    return entry.data
  }, [isExpired])

  const invalidateGoal = useCallback((goalId: string) => {
    cacheRef.current.goals.delete(goalId)
  }, [])

  const invalidateChildGoals = useCallback((parentId: string) => {
    cacheRef.current.childGoals.delete(parentId)
  }, [])

  const invalidateRootGoals = useCallback(() => {
    cacheRef.current.rootGoals = null
  }, [])

  const clearAllCache = useCallback(() => {
    cacheRef.current.goals.clear()
    cacheRef.current.childGoals.clear()
    cacheRef.current.rootGoals = null
  }, [])

  const batchUpdateCache = useCallback((updates: Array<{ goalId: string; goal: Goal }>) => {
    updates.forEach(({ goal }) => {
      cacheGoal(goal)
    })
  }, [cacheGoal])

  const getCacheStats = useCallback(() => {
    const cache = cacheRef.current
    return {
      goalsCount: cache.goals.size,
      childGoalsCount: cache.childGoals.size,
      hasRootGoals: !!cache.rootGoals,
      memoryUsage: {
        goals: cache.goals.size,
        childGoals: cache.childGoals.size,
        total: cache.goals.size + cache.childGoals.size + (cache.rootGoals ? 1 : 0)
      }
    }
  }, [])

  return {
    cacheGoal,
    getCachedGoal,
    invalidateGoal,
    cacheChildGoals,
    getCachedChildGoals,
    invalidateChildGoals,
    cacheRootGoals,
    getCachedRootGoals,
    invalidateRootGoals,
    batchUpdateCache,
    clearAllCache,
    getCacheStats,
    cleanupExpiredEntries
  }
}
