import { useMemo } from 'react'
import { Task, SortDirection } from '../types'
import { matchesTimeContext } from '../utils/taskTimeUtils'
import { sortTasksByField, SortType } from '../utils/taskSorting'

interface TimeSlice {
  id: string
  containerId: string
  date: Date
  label: string
  isToday?: boolean
  isCurrentYear?: boolean
}

interface SortState {
  type: SortType
  direction: SortDirection
}

interface UseContainerTasksProps {
  // 基础任务数据 - 支持多个任务源
  taskSources: {
    baseTasks: Task[]
    contextTasks?: Task[]
  }
  
  // 时间片配置
  timeSlices: TimeSlice[]
  contextColumn?: TimeSlice
  
  // 排序状态
  sortStates: Record<string, SortState>
  
  // 视图配置
  viewType: 'days' | 'weeks' | 'months' | 'years' | 'dashboard'
  timeContext: 'day' | 'week' | 'month' | 'year'
  contextType?: 'day' | 'week' | 'month' | 'year'
}

export const useContainerTasks = ({
  taskSources,
  timeSlices,
  contextColumn,
  sortStates,
  viewType,
  timeContext,
  contextType
}: UseContainerTasksProps): Record<string, Task[]> => {
  
  return useMemo(() => {
    const tasks: Record<string, Task[]> = {}
    
    // 处理时间片任务
    timeSlices.forEach((slice, index) => {
      // 过滤匹配时间上下文的任务
      const filteredTasks = taskSources.baseTasks.filter(task => 
        !task.parentId && matchesTimeContext(task, slice.date, timeContext)
      )
      
      // 获取对应列的排序配置
      let sortConfig: SortState
      if (viewType === 'dashboard') {
        // Dashboard模式：根据时间片ID获取排序配置
        const columnKey = slice.id // 'day', 'week', 'month', 'year'
        sortConfig = sortStates[columnKey] || { type: 'createdAt', direction: 'desc' }
      } else {
        // View模式：根据视图类型和列索引生成键名
        const columnKey = `${timeContext}${index}`
        sortConfig = sortStates[columnKey] || { type: 'createdAt', direction: 'desc' }
      }
      
      // 应用排序
      const sortedTasks = sortTasksByField(filteredTasks, sortConfig.type, sortConfig.direction)
      tasks[slice.containerId] = sortedTasks
    })
    
    // 处理上下文列任务（如果存在）
    if (contextColumn && taskSources.contextTasks && contextType) {
      const filteredContextTasks = taskSources.contextTasks.filter(task => 
        !task.parentId && matchesTimeContext(task, contextColumn.date, contextType)
      )
      
      // 获取上下文列的排序配置
      let contextSortConfig: SortState
      if (viewType === 'dashboard') {
        // Dashboard通常没有上下文列
        contextSortConfig = sortStates.context || { type: 'createdAt', direction: 'desc' }
      } else {
        const contextKey = getContextColumnKey(viewType)
        contextSortConfig = sortStates[contextKey] || { type: 'createdAt', direction: 'desc' }
      }
      
      const sortedContextTasks = sortTasksByField(filteredContextTasks, contextSortConfig.type, contextSortConfig.direction)
      tasks[contextColumn.containerId] = sortedContextTasks
    }
    
    console.log(`${viewType}: Container tasks computed with sorting:`, tasks)
    return tasks
  }, [
    taskSources.baseTasks,
    taskSources.contextTasks,
    timeSlices,
    contextColumn,
    sortStates,
    viewType,
    timeContext,
    contextType
  ])
}

// 辅助函数：根据视图类型获取上下文列的键名
function getContextColumnKey(viewType: string): string {
  switch (viewType) {
    case 'days': return 'weekContext'
    case 'weeks': return 'monthContext'
    case 'months': return 'yearContext'
    default: return 'context'
  }
}