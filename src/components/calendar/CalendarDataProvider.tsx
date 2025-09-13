import React, { createContext, useContext, useMemo, useCallback } from 'react'
import { useData } from '../../contexts/DataContext'
import { Task, SortType, SortDirection } from '../../types'
import { useCalendarData } from '../../hooks/useCalendarData'
import { useCalendarTasks } from '../../hooks/useCalendarTasks'
import { sortTasksByField } from '../../utils/taskSorting'

// 排序状态接口
interface SortState {
  type: SortType
  direction: SortDirection
}

// CalendarDataProvider接口
interface CalendarDataContextType {
  // 统一数据源
  containerTasks: Record<string, Task[]>
  sortStates: Record<string, SortState>
  
  // 统一操作接口
  updateSort: (containerId: string, sortType: SortType, direction: SortDirection) => void
  moveTasks: (taskId: string, fromContainer: string, toContainer: string) => Promise<void>
  
  // 日历特定数据
  weeks: any[]
  monthNames: string[]
  weekdayHeaders: string[]
  
  // 加载状态
  isLoading: boolean
  error: string | null
}

interface CalendarDataProviderProps {
  year: number
  month: number
  selectedDate: Date
  children: React.ReactNode
  // 外部排序状态管理（可选，用于状态提升）
  externalSortStates?: Record<string, SortState>
  onSortChange?: (containerId: string, sortType: SortType, direction: SortDirection) => void
  // 外部容器任务（用于拖拽预览）
  externalContainerTasks?: Record<string, Task[]>
}

// 创建Context
const CalendarDataContext = createContext<CalendarDataContextType | null>(null)

/**
 * Calendar模块统一数据提供者
 * 
 * 职责：
 * - 统一数据源管理，消除中间转换层
 * - 统一排序状态管理和操作接口
 * - 为所有Calendar子组件提供一致的数据访问
 * - 集中处理业务逻辑，简化组件职责
 */
export const CalendarDataProvider: React.FC<CalendarDataProviderProps> = ({
  year,
  month,
  selectedDate,
  children,
  externalSortStates,
  onSortChange: externalOnSortChange,
  externalContainerTasks
}) => {
  const { dayTasks, weekTasks, updateTask, refreshData } = useData()
  const today = useMemo(() => new Date(), [])

  // 使用现有hooks获取基础数据
  const { containerTasks: processedContainerTasks } = useCalendarTasks({
    year,
    month,
    dayTasks,
    weekTasks,
    externalContainerTasks
  })

  // 使用日历数据hook
  const { weeks, monthNames, weekdayHeaders } = useCalendarData({
    year,
    month,
    selectedDate,
    today,
    containerTasks: externalContainerTasks || processedContainerTasks,
    dayTasks,
    weekTasks
  })

  // 内部排序状态管理（当没有外部状态时使用）
  const [internalSortStates, setInternalSortStates] = React.useState<Record<string, SortState>>({})

  // 优先使用外部排序状态，否则使用内部状态
  const activeSortStates = externalSortStates || internalSortStates

  // 统一排序更新接口 - 支持自定义排序的完整实现
  const updateSort = useCallback(async (containerId: string, sortType: SortType, direction: SortDirection) => {
    // 对于自定义排序，需要先设置 customOrder 字段
    if (sortType === 'custom') {
      const tasks = (externalContainerTasks || processedContainerTasks)[containerId] || []
      const updatePromises = tasks.map((task, index) => 
        updateTask(task.id, {
          customOrder: (index + 1) * 100,  // 100, 200, 300...
          updatedAt: new Date()
        })
      )
      
      try {
        await Promise.all(updatePromises)
        await refreshData()
        
        // 更新排序状态
        if (externalOnSortChange) {
          externalOnSortChange(containerId, sortType, direction)
        } else {
          setInternalSortStates(prev => ({
            ...prev,
            [containerId]: { type: sortType, direction }
          }))
        }
      } catch (error) {
        console.error('设置自定义排序失败:', error)
        // TODO: 考虑添加用户友好的错误提示，如Toast通知
      }
    } else {
      // 普通排序直接更新状态
      if (externalOnSortChange) {
        externalOnSortChange(containerId, sortType, direction)
      } else {
        setInternalSortStates(prev => ({
          ...prev,
          [containerId]: { type: sortType, direction }
        }))
      }
    }
  }, [externalOnSortChange, externalContainerTasks, processedContainerTasks, updateTask, refreshData])

  // 统一任务移动接口
  const moveTasks = useCallback(async (taskId: string, fromContainer: string, toContainer: string) => {
    // 这里实现跨容器任务移动逻辑
    // 当前先保持简单实现，后续可以扩展
    console.log(`移动任务 ${taskId} 从 ${fromContainer} 到 ${toContainer}`)
    // TODO: 实现实际的任务移动逻辑
  }, [updateTask])

  // 应用排序状态到容器任务
  const sortedContainerTasks = useMemo(() => {
    const baseTasks = externalContainerTasks || processedContainerTasks
    const sorted: Record<string, Task[]> = {}
    
    Object.keys(baseTasks).forEach(containerId => {
      const tasks = baseTasks[containerId] || []
      const sortState = activeSortStates[containerId]
      
      if (sortState) {
        // 应用指定排序
        sorted[containerId] = sortTasksByField(tasks, sortState.type, sortState.direction)
      } else {
        // 使用默认排序
        sorted[containerId] = sortTasksByField(tasks, 'createdAt', 'asc')
      }
    })
    
    return sorted
  }, [externalContainerTasks, processedContainerTasks, activeSortStates])

  // Context值
  const contextValue: CalendarDataContextType = {
    containerTasks: sortedContainerTasks,
    sortStates: activeSortStates,
    updateSort,
    moveTasks,
    weeks,
    monthNames,
    weekdayHeaders,
    isLoading: false, // TODO: 实际加载状态
    error: null // TODO: 实际错误状态
  }

  return (
    <CalendarDataContext.Provider value={contextValue}>
      {children}
    </CalendarDataContext.Provider>
  )
}

/**
 * 使用Calendar数据的Hook
 * 为Calendar子组件提供统一的数据访问接口
 */
export const useCalendarDataContext = (): CalendarDataContextType => {
  const context = useContext(CalendarDataContext)
  if (!context) {
    throw new Error('useCalendarDataContext must be used within CalendarDataProvider')
  }
  return context
}

// 为了向后兼容，提供类型导出
export type { CalendarDataContextType, SortState }