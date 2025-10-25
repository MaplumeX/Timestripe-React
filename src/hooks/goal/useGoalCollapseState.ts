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
