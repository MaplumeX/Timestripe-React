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

/**
 * 目标缓存hook，减少重复的数据获取
 */
export const useGoalCache = (defaultTTL = 5000) => {
  const cacheRef = useRef<GoalCache>({
    goals: new Map(),
    childGoals: new Map(),
    rootGoals: null
  })

  // 检查缓存条目是否过期
  const isExpired = useCallback((entry: CacheEntry<any>): boolean => {
    return Date.now() - entry.timestamp > entry.ttl
  }, [])

  // 清理过期的缓存条目
  const cleanupExpiredEntries = useCallback(() => {
    const cache = cacheRef.current

    // 清理过期的目标缓存
    for (const [key, entry] of cache.goals.entries()) {
      if (isExpired(entry)) {
        cache.goals.delete(key)
      }
    }

    // 清理过期的子目标缓存
    for (const [key, entry] of cache.childGoals.entries()) {
      if (isExpired(entry)) {
        cache.childGoals.delete(key)
      }
    }

    // 清理过期的根目标缓存
    if (cache.rootGoals && isExpired(cache.rootGoals)) {
      cache.rootGoals = null
    }
  }, [isExpired])

  // 定期清理过期缓存
  useEffect(() => {
    const interval = setInterval(cleanupExpiredEntries, defaultTTL)
    return () => clearInterval(interval)
  }, [cleanupExpiredEntries, defaultTTL])

  // 缓存单个目标
  const cacheGoal = useCallback((goal: Goal, ttl = defaultTTL) => {
    cacheRef.current.goals.set(goal.id, {
      data: goal,
      timestamp: Date.now(),
      ttl
    })
  }, [defaultTTL])

  // 获取缓存的目标
  const getCachedGoal = useCallback((goalId: string): Goal | null => {
    const entry = cacheRef.current.goals.get(goalId)
    if (!entry || isExpired(entry)) {
      cacheRef.current.goals.delete(goalId)
      return null
    }
    return entry.data
  }, [isExpired])

  // 缓存子目标列表
  const cacheChildGoals = useCallback((parentId: string, children: Goal[], ttl = defaultTTL) => {
    cacheRef.current.childGoals.set(parentId, {
      data: children,
      timestamp: Date.now(),
      ttl
    })
  }, [defaultTTL])

  // 获取缓存的子目标
  const getCachedChildGoals = useCallback((parentId: string): Goal[] | null => {
    const entry = cacheRef.current.childGoals.get(parentId)
    if (!entry || isExpired(entry)) {
      cacheRef.current.childGoals.delete(parentId)
      return null
    }
    return entry.data
  }, [isExpired])

  // 缓存根目标列表
  const cacheRootGoals = useCallback((rootGoals: Goal[], ttl = defaultTTL) => {
    cacheRef.current.rootGoals = {
      data: rootGoals,
      timestamp: Date.now(),
      ttl
    }
  }, [defaultTTL])

  // 获取缓存的根目标
  const getCachedRootGoals = useCallback((): Goal[] | null => {
    const entry = cacheRef.current.rootGoals
    if (!entry || isExpired(entry)) {
      cacheRef.current.rootGoals = null
      return null
    }
    return entry.data
  }, [isExpired])

  // 使目标缓存失效
  const invalidateGoal = useCallback((goalId: string) => {
    cacheRef.current.goals.delete(goalId)
  }, [])

  // 使子目标缓存失效
  const invalidateChildGoals = useCallback((parentId: string) => {
    cacheRef.current.childGoals.delete(parentId)
  }, [])

  // 使根目标缓存失效
  const invalidateRootGoals = useCallback(() => {
    cacheRef.current.rootGoals = null
  }, [])

  // 清空所有缓存
  const clearAllCache = useCallback(() => {
    cacheRef.current.goals.clear()
    cacheRef.current.childGoals.clear()
    cacheRef.current.rootGoals = null
  }, [])

  // 批量更新缓存
  const batchUpdateCache = useCallback((updates: Array<{ goalId: string; goal: Goal }>) => {
    updates.forEach(({ goal }) => {
      cacheGoal(goal)
    })
  }, [cacheGoal])

  // 获取缓存统计信息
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
    // 目标缓存
    cacheGoal,
    getCachedGoal,
    invalidateGoal,
    
    // 子目标缓存
    cacheChildGoals,
    getCachedChildGoals,
    invalidateChildGoals,
    
    // 根目标缓存
    cacheRootGoals,
    getCachedRootGoals,
    invalidateRootGoals,
    
    // 批量操作
    batchUpdateCache,
    clearAllCache,
    
    // 工具函数
    getCacheStats,
    cleanupExpiredEntries
  }
}