/**
 * Hook：useGoalHierarchy
 * 职责：管理目标层级（子目标加载/展开/新增）与相关 UI 状态（加载态/新增输入显隐）。
 * 设计：
 * - 数据来源：DataContext.getChildGoals/createSubGoal；
 * - 折叠状态：通过 useGoalCollapseState 进行全局持久化（localStorage）；
 * - 时域一致：子目标 horizon 与父级一致；若为 hours 则退化为 days；
 * 行为：
 * - 加载/刷新子目标、展开/折叠切换、切换新增输入、提交新增子目标；
 * 返回：
 * - childGoals/showChildren/hasChildren/loading 与操作方法（toggleChildrenVisibility 等）。
 */
import { useState, useEffect, useCallback } from 'react'
import { useData } from '../../contexts/DataContext'
import { Goal } from '../../types'
import { useGoalCollapseState } from './useGoalCollapseState'

/**
 * useGoalHierarchy 入参
 * @property goal 当前目标
 * @property onGoalUpdated 子目标变更后向上通知
 */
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
