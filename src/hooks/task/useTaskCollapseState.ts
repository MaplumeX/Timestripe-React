import { useState, useCallback } from 'react'

// 全局折叠状态管理
// 使用 Map 来存储每个任务的折叠状态，支持localStorage持久化
const globalCollapseState = new Map<string, boolean>()

// 从localStorage加载折叠状态
const loadCollapseStates = (): void => {
  try {
    const stored = localStorage.getItem('task-collapse-states')
    if (stored) {
      const statesObject = JSON.parse(stored)
      Object.entries(statesObject).forEach(([taskId, collapsed]) => {
        globalCollapseState.set(taskId, collapsed as boolean)
      })
    }
  } catch (error) {
    console.warn('Failed to load collapse states:', error)
  }
}

// 保存折叠状态到localStorage
const saveCollapseStates = (): void => {
  try {
    const statesObject: Record<string, boolean> = {}
    globalCollapseState.forEach((collapsed, taskId) => {
      statesObject[taskId] = collapsed
    })
    localStorage.setItem('task-collapse-states', JSON.stringify(statesObject))
  } catch (error) {
    console.warn('Failed to save collapse states:', error)
  }
}

// 初始化时加载状态
loadCollapseStates()

export const useTaskCollapseState = () => {
  const [, forceUpdate] = useState({})

  // 获取任务的折叠状态
  const getCollapseState = useCallback((taskId: string): boolean => {
    return globalCollapseState.get(taskId) ?? true // 默认展开
  }, [])

  // 设置任务的折叠状态
  const setCollapseState = useCallback((taskId: string, collapsed: boolean) => {
    globalCollapseState.set(taskId, collapsed)
    saveCollapseStates() // 保存到localStorage
    forceUpdate({}) // 强制更新所有使用此Hook的组件
  }, [])

  // 切换任务的折叠状态
  const toggleCollapseState = useCallback((taskId: string) => {
    const currentState = globalCollapseState.get(taskId) ?? true
    globalCollapseState.set(taskId, !currentState)
    saveCollapseStates() // 保存到localStorage
    forceUpdate({})
    return !currentState
  }, [])

  // 清理任务的折叠状态（任务删除时调用）
  const clearCollapseState = useCallback((taskId: string) => {
    globalCollapseState.delete(taskId)
    saveCollapseStates() // 保存到localStorage
  }, [])

  return {
    getCollapseState,
    setCollapseState,
    toggleCollapseState,
    clearCollapseState
  }
}

// 导出全局状态访问函数，用于非Hook场景
export const getGlobalCollapseState = (taskId: string): boolean => {
  return globalCollapseState.get(taskId) ?? true
}