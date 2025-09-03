import { useState, useCallback } from 'react'

// 全局折叠状态管理
// 使用 Map 来存储每个任务的折叠状态
const globalCollapseState = new Map<string, boolean>()

export const useTaskCollapseState = () => {
  const [, forceUpdate] = useState({})

  // 获取任务的折叠状态
  const getCollapseState = useCallback((taskId: string): boolean => {
    return globalCollapseState.get(taskId) ?? true // 默认展开
  }, [])

  // 设置任务的折叠状态
  const setCollapseState = useCallback((taskId: string, collapsed: boolean) => {
    globalCollapseState.set(taskId, collapsed)
    forceUpdate({}) // 强制更新所有使用此Hook的组件
  }, [])

  // 切换任务的折叠状态
  const toggleCollapseState = useCallback((taskId: string) => {
    const currentState = globalCollapseState.get(taskId) ?? true
    globalCollapseState.set(taskId, !currentState)
    forceUpdate({})
    return !currentState
  }, [])

  // 清理任务的折叠状态（任务删除时调用）
  const clearCollapseState = useCallback((taskId: string) => {
    globalCollapseState.delete(taskId)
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