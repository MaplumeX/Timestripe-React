import { useState, useEffect, useCallback } from 'react'
import { useData } from '../../contexts/DataContext'
import { Goal } from '../../types'
import { useGoalCollapseState } from './useGoalCollapseState'

interface UseGoalHierarchyProps {
  goal: Goal
  onGoalUpdated?: () => void
}

export const useGoalHierarchy = ({ goal, onGoalUpdated }: UseGoalHierarchyProps) => {
  const [childGoals, setChildGoals] = useState<Goal[]>([])
  const [showAddSubGoalInput, setShowAddSubGoalInput] = useState(false)
  const [loading, setLoading] = useState(false)
  
  const { getChildGoals, createSubGoal } = useData()
  const { getCollapseState, toggleCollapseState } = useGoalCollapseState()
  
  const showChildren = getCollapseState(goal.id)

  const loadChildGoals = useCallback(async () => {
    try {
      setLoading(true)
      const children = await getChildGoals(goal.id)
      setChildGoals(children)
    } catch (error) {
      console.error('Failed to load child goals:', error)
      setChildGoals([])
    } finally {
      setLoading(false)
    }
  }, [goal.id, getChildGoals])

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true)
        const children = await getChildGoals(goal.id)
        setChildGoals(children)
      } catch (error) {
        console.error('Failed to load child goals:', error)
        setChildGoals([])
      } finally {
        setLoading(false)
      }
    }
    
    loadData()
  }, [goal.id, goal.childrenIds.length, getChildGoals])

  const toggleChildrenVisibility = useCallback(() => {
    toggleCollapseState(goal.id)
  }, [goal.id, toggleCollapseState])

  const toggleAddSubGoalInput = useCallback(() => {
    setShowAddSubGoalInput(prev => !prev)
  }, [])

  const addSubGoal = useCallback(async (title: string) => {
    if (!title.trim()) return null

    try {
      const newSubGoal = await createSubGoal(goal.id, {
        title: title.trim(),
        description: undefined,
        completed: false,
        childrenIds: [],
        horizon: goal.horizon === 'hours' ? 'days' : goal.horizon
      })

      setChildGoals(prev => [...prev, newSubGoal])
      setShowAddSubGoalInput(false)
      onGoalUpdated?.()
      
      return newSubGoal
    } catch (error) {
      console.error('Failed to create sub goal:', error)
      throw error
    }
  }, [goal.id, goal.horizon, createSubGoal, onGoalUpdated])

  const handleChildGoalUpdated = useCallback(() => {
    loadChildGoals()
    onGoalUpdated?.()
  }, [loadChildGoals, onGoalUpdated])

  return {
    childGoals,
    showChildren,
    showAddSubGoalInput,
    loading,
    hasChildren: goal.childrenIds.length > 0 || childGoals.length > 0,
    toggleChildrenVisibility,
    toggleAddSubGoalInput,
    addSubGoal,
    loadChildGoals,
    handleChildGoalUpdated
  }
}
