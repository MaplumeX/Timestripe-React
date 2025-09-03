import { useState, useEffect, useCallback } from 'react'
import { useData } from '../../contexts/DataContext'
import { Task } from '../../types'
import { useTaskCollapseState } from './useTaskCollapseState'

interface UseTaskHierarchyProps {
  task: Task
  onTaskUpdated?: () => void
}

export const useTaskHierarchy = ({ task, onTaskUpdated }: UseTaskHierarchyProps) => {
  const [childTasks, setChildTasks] = useState<Task[]>([])
  const [showAddSubTaskInput, setShowAddSubTaskInput] = useState(false)
  const [loading, setLoading] = useState(false)
  
  const { getChildTasks, createSubTask } = useData()
  const { getCollapseState, toggleCollapseState } = useTaskCollapseState()
  
  // 使用全局折叠状态
  const showChildren = getCollapseState(task.id)

  // 加载子任务
  const loadChildTasks = useCallback(async () => {
    if (!task.childrenIds.length) {
      setChildTasks([])
      return
    }

    try {
      setLoading(true)
      const children = await getChildTasks(task.id)
      setChildTasks(children)
    } catch (error) {
      console.error('Failed to load child tasks:', error)
      setChildTasks([])
    } finally {
      setLoading(false)
    }
  }, [task.id, task.childrenIds.length, getChildTasks])

  // 初始加载和依赖更新时重新加载
  useEffect(() => {
    const loadData = async () => {
      if (!task.childrenIds.length) {
        setChildTasks([])
        return
      }

      try {
        setLoading(true)
        const children = await getChildTasks(task.id)
        setChildTasks(children)
      } catch (error) {
        console.error('Failed to load child tasks:', error)
        setChildTasks([])
      } finally {
        setLoading(false)
      }
    }
    
    loadData()
  }, [task.id, task.childrenIds.length, getChildTasks])

  // 切换子任务显示/隐藏 - 使用全局状态管理
  const toggleChildrenVisibility = useCallback(() => {
    toggleCollapseState(task.id)
  }, [task.id, toggleCollapseState])

  // 显示/隐藏添加子任务输入框
  const toggleAddSubTaskInput = useCallback(() => {
    setShowAddSubTaskInput(prev => !prev)
  }, [])

  // 添加子任务
  const addSubTask = useCallback(async (title: string) => {
    if (!title.trim()) return null

    try {
      const newSubTask = await createSubTask(task.id, {
        title: title.trim(),
        description: undefined,
        completed: false,
        childrenIds: [],
        horizon: task.horizon === 'hours' ? 'days' : task.horizon
      })

      // 更新本地状态
      setChildTasks(prev => [...prev, newSubTask])
      setShowAddSubTaskInput(false)
      onTaskUpdated?.()
      
      return newSubTask
    } catch (error) {
      console.error('Failed to create sub task:', error)
      throw error
    }
  }, [task.id, task.horizon, createSubTask, onTaskUpdated])

  // 子任务更新回调
  const handleChildTaskUpdated = useCallback(() => {
    loadChildTasks()
    onTaskUpdated?.()
  }, [loadChildTasks, onTaskUpdated])

  return {
    childTasks,
    showChildren,
    showAddSubTaskInput,
    loading,
    hasChildren: task.childrenIds.length > 0,
    toggleChildrenVisibility,
    toggleAddSubTaskInput,
    addSubTask,
    loadChildTasks,
    handleChildTaskUpdated
  }
}