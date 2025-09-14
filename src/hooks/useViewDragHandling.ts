import { useState, useCallback, useMemo } from 'react'
import { DragEndEvent, DragStartEvent, DragOverEvent, DropAnimation, defaultDropAnimation } from '@dnd-kit/core'
import { Task, SortDirection } from '../types'
import { findTaskContainer, isValidCrossColumnMove, updateTaskTimeFields } from '../utils/crossColumnDrag'
import { sortTasksByField, arrayMove } from '../utils/taskSorting'

interface TimeSlice {
  id: string
  containerId: string
  date: Date
  label: string
  isToday?: boolean
  isCurrentYear?: boolean
}

// 从容器ID解析日期的辅助函数 - 支持统一的calendar前缀格式
function parseDateFromContainerId(containerId: string): Date | null {
  // 解析 calendar-day-YYYY-M-D 格式
  const calendarDayMatch = containerId.match(/^calendar-day-(\d{4})-(\d{1,2})-(\d{1,2})$/)
  if (calendarDayMatch) {
    const [, year, month, day] = calendarDayMatch
    return new Date(parseInt(year), parseInt(month), parseInt(day))
  }
  
  // 解析 calendar-week-YYYY-WW 格式
  const calendarWeekMatch = containerId.match(/^calendar-week-(\d{4})-(\d{1,2})$/)
  if (calendarWeekMatch) {
    const [, year, weekNumber] = calendarWeekMatch
    return new Date(parseInt(year), 0, 1 + (parseInt(weekNumber) - 1) * 7)
  }
  
  // 兼容旧格式 - day-YYYY-M-D 格式
  const dayMatch = containerId.match(/^day-(\d{4})-(\d{1,2})-(\d{1,2})$/)
  if (dayMatch) {
    const [, year, month, day] = dayMatch
    return new Date(parseInt(year), parseInt(month), parseInt(day))
  }
  
  // 兼容旧格式 - week-YYYY-WW 格式
  const weekMatch = containerId.match(/^week-(\d{4})-(\d{1,2})$/)
  if (weekMatch) {
    const [, year, weekNumber] = weekMatch
    return new Date(parseInt(year), 0, 1 + (parseInt(weekNumber) - 1) * 7)
  }
  
  return null
}

interface UseViewDragHandlingProps {
  containerTasks: Record<string, Task[]>
  updateTask: (id: string, updates: Partial<Task>) => Promise<void>
  refreshData: () => Promise<void>
  timeSlices: TimeSlice[]
  contextColumn?: TimeSlice
  currentDate: Date
  viewType: 'dashboard' | 'days' | 'weeks' | 'months' | 'years' | 'calendar'
  updateViewSort?: (view: string, column: string, sortType: any, direction: SortDirection) => void
  updateColumnSort?: (column: string, sortType: any, direction: SortDirection) => void
}

export const useViewDragHandling = ({
  containerTasks,
  updateTask,
  refreshData,
  timeSlices,
  contextColumn,
  currentDate,
  viewType,
  updateViewSort,
  updateColumnSort
}: UseViewDragHandlingProps) => {
  const [dragPreviewTasks, setDragPreviewTasks] = useState<Record<string, Task[]> | null>(null)
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null)

  // 实时预览容器任务：优先使用拖拽预览数据，否则使用原始数据
  const previewContainerTasks = useMemo(() => {
    if (dragPreviewTasks) {
      return dragPreviewTasks
    }
    return containerTasks
  }, [dragPreviewTasks, containerTasks, viewType])

  // 获取列索引的辅助函数 - 增强支持 calendar viewType
  const getColumnIndexFromContainerId = useCallback((containerId: string): number | string | null => {
    // 处理Dashboard视图的容器ID格式
    if (viewType === 'dashboard') {
      // 统一处理所有Calendar容器 - 单一层级识别
      if (containerId.startsWith('calendar-')) {
        if (containerId.startsWith('calendar-year-')) return 'year'
        if (containerId.startsWith('calendar-month-')) return 'monthGoals'
        if (containerId.startsWith('calendar-day-')) return 'calendarDay'
        if (containerId.startsWith('calendar-week-')) return 'calendarWeek'
      }
      
      // HorizonsDashboard的通用格式容器ID
      if (containerId.startsWith('day-')) return 0
      if (containerId.startsWith('week-')) return 1
      if (containerId.startsWith('month-')) return 2  
      if (containerId.startsWith('year-')) return 3
      
      return null
    }
    
    // 处理Calendar视图的容器ID格式 - 新增支持
    if (viewType === 'calendar') {
      // Calendar 独立视图的容器识别
      if (containerId.startsWith('calendar-year-')) return 'year'
      if (containerId.startsWith('calendar-month-')) return 'monthGoals'
      if (containerId.startsWith('calendar-day-')) return 'calendarDay'
      if (containerId.startsWith('calendar-week-')) return 'calendarWeek'
      
      return null
    }
    
    // 处理上下文列
    if (contextColumn && containerId === contextColumn.containerId) {
      return 'context'
    }
    
    // 处理其他视图的timeSlices格式
    const sliceIndex = timeSlices.findIndex(slice => slice.containerId === containerId)
    return sliceIndex !== -1 ? sliceIndex : null
  }, [timeSlices, contextColumn, viewType])

  // 获取列名称的辅助函数 - 增强支持 calendar viewType
  const getColumnName = useCallback((columnIndex: number | string, containerId?: string): string => {
    if (columnIndex === 'context') {
      switch (viewType) {
        case 'days': return 'weekContext'
        case 'weeks': return 'monthContext'  
        case 'months': return 'yearContext'
        default: return 'context'
      }
    }
    
    // 处理Calendar视图的特殊列名（字符串格式）
    if (typeof columnIndex === 'string') {
      // Calendar视图的动态容器处理
      if (viewType === 'calendar') {
        // 对于calendarDay和calendarWeek，必须返回实际容器ID
        if ((columnIndex === 'calendarDay' || columnIndex === 'calendarWeek') && containerId) {
          return containerId  // 返回完整的容器ID如 'calendar-day-2025-8-14'
        }
        // 对于固定容器（year、monthGoals），返回对应的容器ID
        if ((columnIndex === 'year' || columnIndex === 'monthGoals') && containerId) {
          return containerId  // 返回实际的容器ID
        }
      }
      // 对于其他视图或无containerId的情况，返回字符串列名
      return columnIndex
    }
    
    // Dashboard视图的列名称（数字索引格式）
    if (viewType === 'dashboard') {
      const viewNames = ['day', 'week', 'month', 'year']
      if (typeof columnIndex === 'number' && columnIndex < viewNames.length) {
        return viewNames[columnIndex]
      }
      return 'unknown'
    }
    
    // Calendar视图的列名称 - 新增支持
    if (viewType === 'calendar') {
      // Calendar 视图使用字符串列名，直接返回
      return String(columnIndex)
    }
    
    // 其他视图的列名称
    const prefix = viewType.slice(0, -1) // 'days' -> 'day', 'weeks' -> 'week'
    return `${prefix}${columnIndex}`
  }, [viewType])

  // 拖拽开始处理
  const handleDragStart = useCallback(({ active }: DragStartEvent) => {
    setActiveTaskId(active.id as string)
    
    // 初始化预览状态为当前状态的深拷贝
    const previewState: Record<string, Task[]> = {}
    Object.keys(containerTasks).forEach(key => {
      previewState[key] = [...containerTasks[key]]
    })
    setDragPreviewTasks(previewState)
  }, [containerTasks, viewType])

  // 拖拽悬停处理（实时DOM更新）
  const handleDragOver = useCallback(({ active, over }: DragOverEvent) => {
    if (!over) return

    const baseTasks = dragPreviewTasks || containerTasks
    const activeContainer = findTaskContainer(active.id as string, baseTasks)
    let targetContainer = over.id as string
    
    // 优化容器识别
    if (!baseTasks.hasOwnProperty(targetContainer)) {
      targetContainer = findTaskContainer(over.id as string, baseTasks) || targetContainer
    }
    
    if (!activeContainer || !targetContainer) {
      return
    }

    // 跨栏拖拽 - 实时移动任务
    if (activeContainer !== targetContainer && 
        isValidCrossColumnMove(activeContainer, targetContainer)) {

      setDragPreviewTasks((prevTasks: Record<string, Task[]> | null) => {
        const currentTasks = prevTasks || containerTasks
        
        const activeItems = currentTasks[activeContainer]
        const targetItems = currentTasks[targetContainer]
        const activeTask = activeItems.find((task: Task) => task.id === active.id)
        
        if (!activeTask) return currentTasks

        // 计算插入位置
        let insertIndex = 0
        if (over.id !== targetContainer) {
          insertIndex = targetItems.findIndex((task: Task) => task.id === over.id)
          if (insertIndex === -1) {
            insertIndex = targetItems.length
          }
        } else {
          insertIndex = targetItems.length
        }

        // 创建新的容器状态
        const newTasks = {
          ...currentTasks,
          [activeContainer]: activeItems.filter((task: Task) => task.id !== active.id),
          [targetContainer]: [
            ...targetItems.slice(0, insertIndex),
            activeTask,
            ...targetItems.slice(insertIndex)
          ]
        }

        return newTasks
      })
    }
    // 列内排序 - 实时重排序
    else if (activeContainer === targetContainer && over.id !== active.id) {

      setDragPreviewTasks((prevTasks: Record<string, Task[]> | null) => {
        const currentTasks = prevTasks || containerTasks
        const containerItems = currentTasks[activeContainer]
        
        if (!containerItems || containerItems.length <= 1) {
          return currentTasks
        }

        const activeIndex = containerItems.findIndex((task: Task) => task.id === active.id)
        const overIndex = containerItems.findIndex((task: Task) => task.id === over.id)
        
        if (activeIndex === -1 || overIndex === -1 || activeIndex === overIndex) {
          return currentTasks
        }

        const reorderedItems = arrayMove(containerItems, activeIndex, overIndex)

        const newTasks = {
          ...currentTasks,
          [activeContainer]: reorderedItems
        }

        return newTasks
      })
    }
  }, [containerTasks, dragPreviewTasks, viewType])

  // 拖拽结束处理
  const handleDragEnd = useCallback(async ({ active, over }: DragEndEvent) => {
    const activeTaskId = active.id as string
    
    setActiveTaskId(null)
    
    if (!dragPreviewTasks || !over) {
      setDragPreviewTasks(null)
      return
    }

    const previewTasks = dragPreviewTasks
    const originalActiveContainer = findTaskContainer(activeTaskId, containerTasks)
    const previewActiveContainer = findTaskContainer(activeTaskId, previewTasks)
    
    if (!originalActiveContainer) {
      setDragPreviewTasks(null)
      return
    }

    try {
      // 跨栏移动 - 更新时间字段并重新排序
      if (originalActiveContainer !== previewActiveContainer && previewActiveContainer) {
        const task = containerTasks[originalActiveContainer].find((t: Task) => t.id === activeTaskId)
        if (task) {
          
          // 计算参考日期
          let referenceDate = currentDate
          
          // 首先尝试从timeSlices中找到匹配的日期
          if (previewActiveContainer.includes('-')) {
            const timeSlice = timeSlices.find(s => s.containerId === previewActiveContainer)
            if (timeSlice) {
              referenceDate = timeSlice.date
            } else {
              // 如果timeSlices中没有，尝试从容器ID解析日期（适用于CalendarGrid）
              referenceDate = parseDateFromContainerId(previewActiveContainer) || currentDate
            }
          }
          
          // 更新任务的时间字段
          const timeFieldUpdates = updateTaskTimeFields(task, previewActiveContainer, referenceDate)
          await updateTask(activeTaskId, timeFieldUpdates)
          
          // 重新排序目标列
          const targetColumnTasks = previewTasks[previewActiveContainer]
          const now = new Date()
          const reorderUpdates = targetColumnTasks.map((t: Task, index: number) =>
            updateTask(t.id, { 
              customOrder: (index + 1) * 100,
              updatedAt: now
            })
          )
          
          await Promise.all(reorderUpdates)
          
          // 自动切换到自定义排序
          const columnIndex = getColumnIndexFromContainerId(previewActiveContainer)
          
          console.log('📊 跨栏拖拽: 准备更新排序状态', { 
            previewActiveContainer, 
            columnIndex, 
            viewType 
          })
          
          if (columnIndex !== null) {
            if (viewType === 'calendar') {
              // Calendar视图：直接使用容器ID调用updateColumnSort
              console.log('📊 Calendar: 调用updateColumnSort', { 
                containerId: previewActiveContainer, 
                sortType: 'custom', 
                direction: 'asc' 
              })
              
              if (updateColumnSort) {
                updateColumnSort(previewActiveContainer, 'custom', 'asc')
              }
            } else {
              // 其他视图：使用原有逻辑
              const columnName = getColumnName(columnIndex, previewActiveContainer)
              console.log('📊 其他视图: 调用排序更新', { columnName, viewType })
              
              if (updateViewSort && viewType !== 'dashboard') {
                updateViewSort(`${viewType}View`, columnName, 'custom', 'asc')
              } else if (updateColumnSort) {
                updateColumnSort(columnName, 'custom', 'asc')
              }
            }
          }
        }
      }
      // 列内排序 - 更新customOrder
      else if (originalActiveContainer === previewActiveContainer) {
        const originalOrder = containerTasks[originalActiveContainer]
        const previewOrder = previewTasks[originalActiveContainer]
        
        // 检查顺序是否真的发生了变化
        const orderChanged = originalOrder.length !== previewOrder.length || 
                           originalOrder.some((task: Task, index: number) => 
                             task.id !== previewOrder[index]?.id
                           )
        
        if (orderChanged) {
          
          // 批量更新customOrder
          const now = new Date()
          const updates = previewOrder.map((task: Task, index: number) =>
            updateTask(task.id, { 
              customOrder: (index + 1) * 100,
              updatedAt: now
            })
          )

          await Promise.all(updates)
          
          // 自动切换到自定义排序
          const columnIndex = getColumnIndexFromContainerId(originalActiveContainer)
          
          console.log('📊 列内排序: 准备更新排序状态', { 
            originalActiveContainer, 
            columnIndex, 
            viewType 
          })
          
          if (columnIndex !== null) {
            if (viewType === 'calendar') {
              // Calendar视图：直接使用容器ID调用updateColumnSort
              console.log('📊 Calendar: 列内排序调用updateColumnSort', { 
                containerId: originalActiveContainer, 
                sortType: 'custom', 
                direction: 'asc' 
              })
              
              if (updateColumnSort) {
                updateColumnSort(originalActiveContainer, 'custom', 'asc')
              }
            } else {
              // 其他视图：使用原有逻辑
              const columnName = getColumnName(columnIndex, originalActiveContainer)
              console.log('📊 其他视图: 列内排序调用', { columnName, viewType })
              
              if (updateViewSort && viewType !== 'dashboard') {
                updateViewSort(`${viewType}View`, columnName, 'custom', 'asc')
              } else if (updateColumnSort) {
                updateColumnSort(columnName, 'custom', 'asc')
              }
            }
          }
        }
      }
    } catch (error) {
      console.error(`${viewType}View: Failed to persist drag changes:`, error)
    } finally {
      setDragPreviewTasks(null)
    }
  }, [
    containerTasks, dragPreviewTasks, viewType, updateTask, currentDate, 
    timeSlices, getColumnIndexFromContainerId, getColumnName, 
    updateViewSort, updateColumnSort
  ])

  // 获取活动任务用于DragOverlay
  const activeTask = useMemo(() => {
    if (!activeTaskId) return null
    
    const tasksToSearch = previewContainerTasks
    for (const tasks of Object.values(tasksToSearch)) {
      const task = (tasks as Task[]).find((t: Task) => t.id === activeTaskId)
      if (task) return task
    }
    return null
  }, [activeTaskId, previewContainerTasks])

  // 拖拽动画配置
  const dropAnimation: DropAnimation = {
    ...defaultDropAnimation,
    duration: 150,
  }

  return {
    previewContainerTasks,
    activeTaskId,
    activeTask,
    dropAnimation,
    handleDragStart,
    handleDragOver,
    handleDragEnd
  }
}