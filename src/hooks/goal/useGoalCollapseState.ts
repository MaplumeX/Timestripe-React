import { useState, useCallback } from 'react'

// 全局折叠状态管理
// 使用 Map 来存储每个目标的折叠状态，支持localStorage持久化
const globalCollapseState = new Map<string, boolean>()

// 从localStorage加载折叠状态
const loadCollapseStates = (): void => {
  try {
    const stored = localStorage.getItem('goal-collapse-states')
    if (stored) {
      const statesObject = JSON.parse(stored)
      Object.entries(statesObject).forEach(([goalId, collapsed]) => {
        globalCollapseState.set(goalId, collapsed as boolean)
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
    globalCollapseState.forEach((collapsed, goalId) => {
      statesObject[goalId] = collapsed
    })
    localStorage.setItem('goal-collapse-states', JSON.stringify(statesObject))
  } catch (error) {
    console.warn('Failed to save collapse states:', error)
  }
}

// 初始化时加载状态
loadCollapseStates()

export const useGoalCollapseState = () => {
  const [, forceUpdate] = useState({})

  // 获取目标的折叠状态
  const getCollapseState = useCallback((goalId: string): boolean => {
    return globalCollapseState.get(goalId) ?? true // 默认展开
  }, [])

  // 设置目标的折叠状态
  const setCollapseState = useCallback((goalId: string, collapsed: boolean) => {
    globalCollapseState.set(goalId, collapsed)
    saveCollapseStates() // 保存到localStorage
    forceUpdate({}) // 强制更新所有使用此Hook的组件
  }, [])

  // 切换目标的折叠状态
  const toggleCollapseState = useCallback((goalId: string) => {
    const currentState = globalCollapseState.get(goalId) ?? true
    globalCollapseState.set(goalId, !currentState)
    saveCollapseStates() // 保存到localStorage
    forceUpdate({})
    return !currentState
  }, [])

  // 清理目标的折叠状态（目标删除时调用）
  const clearCollapseState = useCallback((goalId: string) => {
    globalCollapseState.delete(goalId)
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
export const getGlobalCollapseState = (goalId: string): boolean => {
  return globalCollapseState.get(goalId) ?? true
}