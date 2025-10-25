/**
 * Hook：useGoalCollapseState
 * 职责：全局管理目标层级的展开/折叠状态，持久化到 localStorage。
 * 设计：
 * - 存储：使用模块私有 Map 作为单例存根；
 * - 持久化：load/save 到 localStorage，失败时仅内存保持；
 * - 默认：未命中时默认展开（true），保障可见性；
 * API：get/set/toggle/clear 与无 Hook 的 getGlobalCollapseState。
 */
import { useState, useCallback } from 'react'

const globalCollapseState = new Map<string, boolean>()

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

loadCollapseStates()

export const useGoalCollapseState = () => {
  const [, forceUpdate] = useState({})

  const getCollapseState = useCallback((goalId: string): boolean => {
    return globalCollapseState.get(goalId) ?? true
  }, [])

  const setCollapseState = useCallback((goalId: string, collapsed: boolean) => {
    globalCollapseState.set(goalId, collapsed)
    saveCollapseStates()
    forceUpdate({})
  }, [])

  const toggleCollapseState = useCallback((goalId: string) => {
    const currentState = globalCollapseState.get(goalId) ?? true
    globalCollapseState.set(goalId, !currentState)
    saveCollapseStates()
    forceUpdate({})
    return !currentState
  }, [])

  const clearCollapseState = useCallback((goalId: string) => {
    globalCollapseState.delete(goalId)
    saveCollapseStates()
  }, [])

  return {
    getCollapseState,
    setCollapseState,
    toggleCollapseState,
    clearCollapseState
  }
}

export const getGlobalCollapseState = (goalId: string): boolean => {
  return globalCollapseState.get(goalId) ?? true
}
