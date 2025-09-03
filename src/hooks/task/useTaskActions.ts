import { useCallback } from 'react'
import { useData } from '../../contexts/DataContext'
import { Task } from '../../types'
import { useTaskCollapseState } from './useTaskCollapseState'

interface UseTaskActionsProps {
  task: Task
  onTaskUpdated?: () => void
}

export const useTaskActions = ({ task, onTaskUpdated }: UseTaskActionsProps) => {
  const { updateTask, deleteTask } = useData()
  const { clearCollapseState } = useTaskCollapseState()

  const toggleComplete = useCallback(async () => {
    try {
      await updateTask(task.id, { completed: !task.completed })
      onTaskUpdated?.()
    } catch (error) {
      console.error('Failed to toggle task:', error)
      throw error
    }
  }, [task.id, task.completed, updateTask, onTaskUpdated])

  const updateTitle = useCallback(async (title: string) => {
    try {
      await updateTask(task.id, { title: title.trim() })
      onTaskUpdated?.()
    } catch (error) {
      console.error('Failed to update task title:', error)
      throw error
    }
  }, [task.id, updateTask, onTaskUpdated])

  const updateDescription = useCallback(async (description?: string) => {
    try {
      await updateTask(task.id, { 
        description: description?.trim() || undefined 
      })
      onTaskUpdated?.()
    } catch (error) {
      console.error('Failed to update task description:', error)
      throw error
    }
  }, [task.id, updateTask, onTaskUpdated])

  const updateBackgroundColor = useCallback(async (backgroundColor?: string) => {
    try {
      await updateTask(task.id, { 
        backgroundColor: backgroundColor || undefined 
      })
      onTaskUpdated?.()
    } catch (error) {
      console.error('Failed to update task background color:', error)
      throw error
    }
  }, [task.id, updateTask, onTaskUpdated])

  const updateBatch = useCallback(async (updates: Partial<Task>) => {
    try {
      await updateTask(task.id, updates)
      onTaskUpdated?.()
    } catch (error) {
      console.error('Failed to batch update task:', error)
      throw error
    }
  }, [task.id, updateTask, onTaskUpdated])

  const deleteCurrentTask = useCallback(async () => {
    try {
      await deleteTask(task.id)
      // 清理任务的折叠状态
      clearCollapseState(task.id)
      onTaskUpdated?.()
    } catch (error) {
      console.error('Failed to delete task:', error)
      throw error
    }
  }, [task.id, deleteTask, clearCollapseState, onTaskUpdated])

  return {
    toggleComplete,
    updateTitle,
    updateDescription,
    updateBackgroundColor,
    updateBatch,
    deleteCurrentTask
  }
}