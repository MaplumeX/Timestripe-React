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
  
  // 使用全局折叠状态
  const showChildren = getCollapseState(goal.id)

  // 加载子目标
  const loadChildGoals = useCallback(async () => {
    if (!goal.childrenIds.length) {
      setChildGoals([])
      return
    }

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
  }, [goal.id, goal.childrenIds.length, getChildGoals])

  // 初始加载和依赖更新时重新加载
  useEffect(() => {
    const loadData = async () => {
      if (!goal.childrenIds.length) {
        setChildGoals([])
        return
      }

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

  // 切换子目标显示/隐藏 - 使用全局状态管理
  const toggleChildrenVisibility = useCallback(() => {
    toggleCollapseState(goal.id)
  }, [goal.id, toggleCollapseState])

  // 显示/隐藏添加子目标输入框
  const toggleAddSubGoalInput = useCallback(() => {
    setShowAddSubGoalInput(prev => !prev)
  }, [])

  // 添加子目标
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

      // 更新本地状态
      setChildGoals(prev => [...prev, newSubGoal])
      setShowAddSubGoalInput(false)
      onGoalUpdated?.()
      
      return newSubGoal
    } catch (error) {
      console.error('Failed to create sub goal:', error)
      throw error
    }
  }, [goal.id, goal.horizon, createSubGoal, onGoalUpdated])

  // 子目标更新回调
  const handleChildGoalUpdated = useCallback(() => {
    loadChildGoals()
    onGoalUpdated?.()
  }, [loadChildGoals, onGoalUpdated])

  return {
    childGoals,
    showChildren,
    showAddSubGoalInput,
    loading,
    hasChildren: goal.childrenIds.length > 0,
    toggleChildrenVisibility,
    toggleAddSubGoalInput,
    addSubGoal,
    loadChildGoals,
    handleChildGoalUpdated
  }
}