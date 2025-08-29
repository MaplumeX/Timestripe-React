import { useCallback, useMemo, useState, useEffect } from 'react'
import { Task } from '../../types'

// 优化的任务更新工具函数
export const useOptimizedTaskUpdates = () => {
  // 增量更新任务列表
  const updateTaskInList = useCallback((tasks: Task[], updatedTask: Task): Task[] => {
    return tasks.map(task => 
      task.id === updatedTask.id ? updatedTask : task
    )
  }, [])

  // 从任务列表中移除任务
  const removeTaskFromList = useCallback((tasks: Task[], taskId: string): Task[] => {
    return tasks.filter(task => task.id !== taskId)
  }, [])

  // 向任务列表添加新任务
  const addTaskToList = useCallback((tasks: Task[], newTask: Task): Task[] => {
    // 检查任务是否已存在，避免重复
    const existingIndex = tasks.findIndex(t => t.id === newTask.id)
    if (existingIndex >= 0) {
      return updateTaskInList(tasks, newTask)
    }
    return [...tasks, newTask]
  }, [updateTaskInList])

  // 批量更新任务列表
  const batchUpdateTasks = useCallback((tasks: Task[], updates: Task[]): Task[] => {
    const taskMap = new Map(tasks.map(task => [task.id, task]))
    
    updates.forEach(updatedTask => {
      taskMap.set(updatedTask.id, updatedTask)
    })
    
    return Array.from(taskMap.values())
  }, [])

  return {
    updateTaskInList,
    removeTaskFromList,
    addTaskToList,
    batchUpdateTasks
  }
}

// 优化的任务过滤器
export const useTaskFilters = () => {
  // 根据horizon过滤任务
  const filterByHorizon = useCallback((tasks: Task[], horizon: Task['horizon']): Task[] => {
    return tasks.filter(task => task.horizon === horizon)
  }, [])

  // 获取根任务（没有parent的任务）
  const getRootTasks = useCallback((tasks: Task[]): Task[] => {
    return tasks.filter(task => !task.parentId)
  }, [])

  // 获取特定父任务的子任务
  const getChildTasksById = useCallback((tasks: Task[], parentId: string): Task[] => {
    return tasks.filter(task => task.parentId === parentId)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
  }, [])

  return {
    filterByHorizon,
    getRootTasks,
    getChildTasksById
  }
}

// Memoized selectors
export const useTaskSelectors = (tasks: Task[]) => {
  // 按horizon分组的任务
  const tasksByHorizon = useMemo(() => ({
    days: tasks.filter(task => task.horizon === 'days'),
    weeks: tasks.filter(task => task.horizon === 'weeks'),
    months: tasks.filter(task => task.horizon === 'months'),
    years: tasks.filter(task => task.horizon === 'years'),
    hours: tasks.filter(task => task.horizon === 'hours')
  }), [tasks])

  // 根任务映射
  const rootTasksByHorizon = useMemo(() => ({
    days: tasks.filter(task => task.horizon === 'days' && !task.parentId),
    weeks: tasks.filter(task => task.horizon === 'weeks' && !task.parentId),
    months: tasks.filter(task => task.horizon === 'months' && !task.parentId),
    years: tasks.filter(task => task.horizon === 'years' && !task.parentId),
    hours: tasks.filter(task => task.horizon === 'hours' && !task.parentId)
  }), [tasks])

  // 任务统计
  const taskStats = useMemo(() => {
    const total = tasks.length
    const completed = tasks.filter(task => task.completed).length
    const pending = total - completed
    const rootTasks = tasks.filter(task => !task.parentId).length
    
    return { total, completed, pending, rootTasks }
  }, [tasks])

  return {
    tasksByHorizon,
    rootTasksByHorizon,
    taskStats
  }
}

// 防抖hook用于批量更新
export const useDebouncedUpdates = () => {
  const [pendingUpdates, setPendingUpdates] = useState<Map<string, Partial<Task>>>(new Map())
  const [updateTimeout, setUpdateTimeout] = useState<number | null>(null)

  const queueUpdate = useCallback((taskId: string, updates: Partial<Task>) => {
    setPendingUpdates(prev => {
      const newMap = new Map(prev)
      const existingUpdates = newMap.get(taskId) || {}
      newMap.set(taskId, { ...existingUpdates, ...updates })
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