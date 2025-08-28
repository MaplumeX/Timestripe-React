import { useCallback, useRef, useEffect } from 'react'
import { Task } from '../../types'

interface CacheEntry<T> {
  data: T
  timestamp: number
  ttl: number
}

interface TaskCache {
  tasks: Map<string, CacheEntry<Task>>
  childTasks: Map<string, CacheEntry<Task[]>>
  rootTasks: CacheEntry<Task[]> | null
}

/**
 * 任务缓存hook，减少重复的数据获取
 */
export const useTaskCache = (defaultTTL = 5000) => {
  const cacheRef = useRef<TaskCache>({
    tasks: new Map(),
    childTasks: new Map(),
    rootTasks: null
  })

  // 检查缓存条目是否过期
  const isExpired = useCallback((entry: CacheEntry<any>): boolean => {
    return Date.now() - entry.timestamp > entry.ttl
  }, [])

  // 清理过期的缓存条目
  const cleanupExpiredEntries = useCallback(() => {
    const cache = cacheRef.current

    // 清理过期的任务缓存
    for (const [key, entry] of cache.tasks.entries()) {
      if (isExpired(entry)) {
        cache.tasks.delete(key)
      }
    }

    // 清理过期的子任务缓存
    for (const [key, entry] of cache.childTasks.entries()) {
      if (isExpired(entry)) {
        cache.childTasks.delete(key)
      }
    }

    // 清理过期的根任务缓存
    if (cache.rootTasks && isExpired(cache.rootTasks)) {
      cache.rootTasks = null
    }
  }, [isExpired])

  // 定期清理过期缓存
  useEffect(() => {
    const interval = setInterval(cleanupExpiredEntries, defaultTTL)
    return () => clearInterval(interval)
  }, [cleanupExpiredEntries, defaultTTL])

  // 缓存单个任务
  const cacheTask = useCallback((task: Task, ttl = defaultTTL) => {
    cacheRef.current.tasks.set(task.id, {
      data: task,
      timestamp: Date.now(),
      ttl
    })
  }, [defaultTTL])

  // 获取缓存的任务
  const getCachedTask = useCallback((taskId: string): Task | null => {
    const entry = cacheRef.current.tasks.get(taskId)
    if (!entry || isExpired(entry)) {
      cacheRef.current.tasks.delete(taskId)
      return null
    }
    return entry.data
  }, [isExpired])

  // 缓存子任务列表
  const cacheChildTasks = useCallback((parentId: string, children: Task[], ttl = defaultTTL) => {
    cacheRef.current.childTasks.set(parentId, {
      data: children,
      timestamp: Date.now(),
      ttl
    })
  }, [defaultTTL])

  // 获取缓存的子任务
  const getCachedChildTasks = useCallback((parentId: string): Task[] | null => {
    const entry = cacheRef.current.childTasks.get(parentId)
    if (!entry || isExpired(entry)) {
      cacheRef.current.childTasks.delete(parentId)
      return null
    }
    return entry.data
  }, [isExpired])

  // 缓存根任务列表
  const cacheRootTasks = useCallback((rootTasks: Task[], ttl = defaultTTL) => {
    cacheRef.current.rootTasks = {
      data: rootTasks,
      timestamp: Date.now(),
      ttl
    }
  }, [defaultTTL])

  // 获取缓存的根任务
  const getCachedRootTasks = useCallback((): Task[] | null => {
    const entry = cacheRef.current.rootTasks
    if (!entry || isExpired(entry)) {
      cacheRef.current.rootTasks = null
      return null
    }
    return entry.data
  }, [isExpired])

  // 使任务缓存失效
  const invalidateTask = useCallback((taskId: string) => {
    cacheRef.current.tasks.delete(taskId)
  }, [])

  // 使子任务缓存失效
  const invalidateChildTasks = useCallback((parentId: string) => {
    cacheRef.current.childTasks.delete(parentId)
  }, [])

  // 使根任务缓存失效
  const invalidateRootTasks = useCallback(() => {
    cacheRef.current.rootTasks = null
  }, [])

  // 清空所有缓存
  const clearAllCache = useCallback(() => {
    cacheRef.current.tasks.clear()
    cacheRef.current.childTasks.clear()
    cacheRef.current.rootTasks = null
  }, [])

  // 批量更新缓存
  const batchUpdateCache = useCallback((updates: Array<{ taskId: string; task: Task }>) => {
    updates.forEach(({ task }) => {
      cacheTask(task)
    })
  }, [cacheTask])

  // 获取缓存统计信息
  const getCacheStats = useCallback(() => {
    const cache = cacheRef.current
    return {
      tasksCount: cache.tasks.size,
      childTasksCount: cache.childTasks.size,
      hasRootTasks: !!cache.rootTasks,
      memoryUsage: {
        tasks: cache.tasks.size,
        childTasks: cache.childTasks.size,
        total: cache.tasks.size + cache.childTasks.size + (cache.rootTasks ? 1 : 0)
      }
    }
  }, [])

  return {
    // 任务缓存
    cacheTask,
    getCachedTask,
    invalidateTask,
    
    // 子任务缓存
    cacheChildTasks,
    getCachedChildTasks,
    invalidateChildTasks,
    
    // 根任务缓存
    cacheRootTasks,
    getCachedRootTasks,
    invalidateRootTasks,
    
    // 批量操作
    batchUpdateCache,
    clearAllCache,
    
    // 工具函数
    getCacheStats,
    cleanupExpiredEntries
  }
}