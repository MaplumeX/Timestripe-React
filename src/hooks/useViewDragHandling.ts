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

// 从容器ID解析日期的辅助函数
function parseDateFromContainerId(containerId: string): Date | null {
  // 解析 day-YYYY-M-D 格式
  const dayMatch = containerId.match(/^day-(\d{4})-(\d{1,2})-(\d{1,2})$/)
  if (dayMatch) {
    const [, year, month, day] = dayMatch
    return new Date(parseInt(year), parseInt(month), parseInt(day))
  }
  
  // 解析 week-YYYY-WW 格式 (需要通过周数计算日期)
  const weekMatch = containerId.match(/^week-(\d{4})-(\d{1,2})$/)
  if (weekMatch) {
    const [, year, weekNumber] = weekMatch
    // 简化：使用年份的第一天作为基准 (实际项目中可能需要精确的周数转日期算法)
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
  viewType: 'dashboard' | 'days' | 'weeks' | 'months' | 'years'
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
      console.log(`${viewType}View: Using drag preview container tasks`)
      return dragPreviewTasks
    }
    return containerTasks
  }, [dragPreviewTasks, containerTasks, viewType])

  // 获取列索引的辅助函数
  const getColumnIndexFromContainerId = useCallback((containerId: string): number | string | null => {
    // 处理Dashboard视图的固定容器ID格式
    if (viewType === 'dashboard') {
      // 优先检查Calendar Grid的特定格式容器ID，避免与HorizonsDashboard冲突
      if (/^day-\d{4}-\d{1,2}-\d{1,2}$/.test(containerId)) return 'calendarDay'
      if (/^week-\d{4}-\d{1,2}$/.test(containerId)) return 'calendarWeek'
      
      // Calendar视图的固定容器ID格式
      if (containerId.startsWith('calendar-year-')) return 'year'
      if (containerId.startsWith('calendar-month-')) return 'monthGoals'
      
      // HorizonsDashboard的通用格式容器ID (放在最后，避免误匹配)
      if (containerId.startsWith('day-')) return 0
      if (containerId.startsWith('week-')) return 1
      if (containerId.startsWith('month-')) return 2  
      if (containerId.startsWith('year-')) return 3
      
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

  // 获取列名称的辅助函数 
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
      // 对于Calendar Grid的动态容器，返回实际的容器ID
      if ((columnIndex === 'calendarDay' || columnIndex === 'calendarWeek') && containerId) {
        return containerId
      }
      // 其他情况直接返回字符串列名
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
    
    // 其他视图的列名称
    const prefix = viewType.slice(0, -1) // 'days' -> 'day', 'weeks' -> 'week'
    return `${prefix}${columnIndex}`
  }, [viewType])

  // 拖拽开始处理
  const handleDragStart = useCallback(({ active }: DragStartEvent) => {
    console.log(`${viewType}View drag started:`, active.id)
    setActiveTaskId(active.id as string)
    
    // 初始化预览状态为当前状态的深拷贝
    const previewState: Record<string, Task[]> = {}
    Object.keys(containerTasks).forEach(key => {
      previewState[key] = [...containerTasks[key]]
    })
    setDragPreviewTasks(previewState)
    console.log(`${viewType}View: Drag preview state initialized`)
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
    
    console.log(`${viewType}View drag over - Real-time update:`, {
      active: active.id,
      over: over.id,
      activeContainer,
      targetContainer,
      isContainerDrop: baseTasks.hasOwnProperty(targetContainer)
    })

    if (!activeContainer || !targetContainer) {
      return
    }

    // 跨栏拖拽 - 实时移动任务
    if (activeContainer !== targetContainer && 
        isValidCrossColumnMove(activeContainer, targetContainer)) {
      
      console.log(`${viewType}View: Real-time cross-column move:`, {
        from: activeContainer,
        to: targetContainer
      })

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

        console.log(`${viewType}View: Cross-column drag preview update:`, {
          task: activeTask.title,
          from: activeContainer,
          to: targetContainer,
          insertIndex
        })
        return newTasks
      })
    }
    // 列内排序 - 实时重排序
    else if (activeContainer === targetContainer && over.id !== active.id) {
      console.log(`${viewType}View: Real-time within-column reorder:`, activeContainer)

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

        console.log(`${viewType}View: Real-time reorder updated:`, {
          container: activeContainer,
          activeIndex,
          overIndex,
          reorderedCount: reorderedItems.length
        })
        return newTasks
      })
    }
  }, [containerTasks, dragPreviewTasks, viewType])

  // 拖拽结束处理
  const handleDragEnd = useCallback(async ({ active, over }: DragEndEvent) => {
    const activeTaskId = active.id as string
    
    console.log(`${viewType}View drag end - Finalizing changes:`, {
      active: activeTaskId,
      over: over?.id,
      hasPreviewState: !!dragPreviewTasks
    })
    
    setActiveTaskId(null)
    
    if (!dragPreviewTasks || !over) {
      console.log(`${viewType}View: No preview changes to persist`)
      setDragPreviewTasks(null)
      return
    }

    const previewTasks = dragPreviewTasks
    const originalActiveContainer = findTaskContainer(activeTaskId, containerTasks)
    const previewActiveContainer = findTaskContainer(activeTaskId, previewTasks)
    
    if (!originalActiveContainer) {
      console.log(`${viewType}View: Cannot find original container for task:`, activeTaskId)
      setDragPreviewTasks(null)
      return
    }

    try {
      // 跨栏移动 - 更新时间字段并重新排序
      if (originalActiveContainer !== previewActiveContainer && previewActiveContainer) {
        const task = containerTasks[originalActiveContainer].find((t: Task) => t.id === activeTaskId)
        if (task) {
          console.log(`${viewType}View: Persisting cross-column move:`, {
            task: task.title,
            from: originalActiveContainer,
            to: previewActiveContainer
          })
          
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
          console.log(`${viewType}View: 获取列索引:`, {
            containerId: previewActiveContainer,
            columnIndex,
            viewType
          })
          
          if (columnIndex !== null) {
            const columnName = getColumnName(columnIndex, previewActiveContainer)
            console.log(`${viewType}View: 将切换到自定义排序:`, {
              columnIndex,
              columnName,
              hasUpdateViewSort: !!updateViewSort,
              hasUpdateColumnSort: !!updateColumnSort
            })
            
            if (updateViewSort && viewType !== 'dashboard') {
              console.log(`${viewType}View: 调用updateViewSort(‘${viewType}View’, ‘${columnName}’, ‘custom’, ‘asc’)`)
              updateViewSort(`${viewType}View`, columnName, 'custom', 'asc')
            } else if (updateColumnSort) {
              console.log(`${viewType}View: 调用updateColumnSort(‘${columnName}’, ‘custom’, ‘asc’)`)
              updateColumnSort(columnName, 'custom', 'asc')
            } else {
              console.log(`${viewType}View: 没有可用的排序更新函数`)
            }
          } else {
            console.log(`${viewType}View: 无法获取列索引从容器ID:`, previewActiveContainer)
          }
          
          console.log(`${viewType}View: Cross-column move persisted successfully`)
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
          console.log(`${viewType}View: Persisting within-column reorder:`, originalActiveContainer)
          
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
          console.log(`${viewType}View: 列内排序-获取列索引:`, {
            containerId: originalActiveContainer,
            columnIndex,
            viewType
          })
          
          if (columnIndex !== null) {
            const columnName = getColumnName(columnIndex, originalActiveContainer)
            console.log(`${viewType}View: 列内排序-将切换到自定义排序:`, {
              columnIndex,
              columnName,
              hasUpdateViewSort: !!updateViewSort,
              hasUpdateColumnSort: !!updateColumnSort
            })
            
            if (updateViewSort && viewType !== 'dashboard') {
              console.log(`${viewType}View: 列内排序-调用updateViewSort(‘${viewType}View’, ‘${columnName}’, ‘custom’, ‘asc’)`)
              updateViewSort(`${viewType}View`, columnName, 'custom', 'asc')
            } else if (updateColumnSort) {
              console.log(`${viewType}View: 列内排序-调用updateColumnSort(‘${columnName}’, ‘custom’, ‘asc’)`)
              updateColumnSort(columnName, 'custom', 'asc')
            } else {
              console.log(`${viewType}View: 列内排序-没有可用的排序更新函数`)
            }
          } else {
            console.log(`${viewType}View: 列内排序-无法获取列索引从容器ID:`, originalActiveContainer)
          }
          
          console.log(`${viewType}View: Within-column reorder persisted successfully`)
        } else {
          console.log(`${viewType}View: No actual order change detected`)
        }
      }
    } catch (error) {
      console.error(`${viewType}View: Failed to persist drag changes:`, error)
    } finally {
      setDragPreviewTasks(null)
      console.log(`${viewType}View: Drag operation completed, preview state cleared`)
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