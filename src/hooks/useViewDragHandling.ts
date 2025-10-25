import { useState, useCallback, useMemo } from 'react'
import { DragEndEvent, DragStartEvent, DragOverEvent, DropAnimation, defaultDropAnimation } from '@dnd-kit/core'
import { Goal, SortDirection } from '../types'
import { findGoalContainer, isValidCrossColumnMove, updateGoalTimeFields } from '../utils/crossColumnDrag'
import { arrayMove, SortType } from '../utils/goalSorting'
import type { ViewSortStates, ColumnSortStates } from '../contexts/SettingsContext'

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
  // 解析 calendar-day-YYYY-M-D 或 YYYY-MM-DD（均为1-12的月份）
  const calendarDayMatch = containerId.match(/^calendar-day-(\d{4})-(\d{1,2})-(\d{1,2})$/)
  if (calendarDayMatch) {
    const [, year, month, day] = calendarDayMatch
    return new Date(parseInt(year), parseInt(month) - 1, parseInt(day))
  }
  
  // 解析 calendar-week-YYYY-WW 格式
  const calendarWeekMatch = containerId.match(/^calendar-week-(\d{4})-(\d{1,2})$/)
  if (calendarWeekMatch) {
    const [, year, weekNumber] = calendarWeekMatch
    return new Date(parseInt(year), 0, 1 + (parseInt(weekNumber) - 1) * 7)
  }
  
  // day-YYYY-M-D 或 YYYY-MM-DD（均解析为本地日期，月份1-12）
  const dayMatch = containerId.match(/^day-(\d{4})-(\d{1,2})-(\d{1,2})$/)
  if (dayMatch) {
    const [, year, month, day] = dayMatch
    return new Date(parseInt(year), parseInt(month) - 1, parseInt(day))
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
  containerGoals: Record<string, Goal[]>
  updateGoal: (id: string, updates: Partial<Goal>) => Promise<void>
  timeSlices: TimeSlice[]
  contextColumn?: TimeSlice
  currentDate: Date
  viewType: 'dashboard' | 'days' | 'weeks' | 'months' | 'years' | 'calendar'
  updateViewSort?: (
    view: keyof ViewSortStates,
    column: string,
    sortType: SortType,
    direction: SortDirection
  ) => void
  // 仪表板（固定列）
  updateColumnSort?: (
    column: keyof ColumnSortStates,
    sortType: SortType,
    direction: SortDirection
  ) => void
  // Calendar（动态容器ID）
  updateContainerSort?: (
    containerId: string,
    sortType: SortType,
    direction: SortDirection
  ) => void
}

export const useViewDragHandling = ({
  containerGoals,
  updateGoal,
  timeSlices,
  contextColumn,
  currentDate,
  viewType,
  updateViewSort,
  updateColumnSort,
  updateContainerSort
}: UseViewDragHandlingProps) => {
  const [dragPreviewGoals, setDragPreviewGoals] = useState<Record<string, Goal[]> | null>(null)
  const [activeGoalId, setActiveGoalId] = useState<string | null>(null)

  // 实时预览容器目标：优先使用拖拽预览数据，否则使用原始数据
  const previewContainerGoals = useMemo(() => {
    if (dragPreviewGoals) {
      return dragPreviewGoals
    }
    return containerGoals
  }, [dragPreviewGoals, containerGoals, viewType])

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
    
    // 处理Calendar视图的容器ID格式（仅采用统一的 calendar-* 前缀）
    if (viewType === 'calendar') {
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
    setActiveGoalId(active.id as string)
    
    // 初始化预览状态为当前状态的深拷贝
    const previewState: Record<string, Goal[]> = {}
    Object.keys(containerGoals).forEach(key => {
      previewState[key] = [...containerGoals[key]]
    })
    setDragPreviewGoals(previewState)
  }, [containerGoals, viewType])

  // 拖拽悬停处理（实时DOM更新）
  const handleDragOver = useCallback(({ active, over }: DragOverEvent) => {
    if (!over) return

    const baseGoals = dragPreviewGoals || containerGoals
    const activeContainer = findGoalContainer(active.id as string, baseGoals)
    let targetContainer = over.id as string
    
    // 优化容器识别
    if (!baseGoals.hasOwnProperty(targetContainer)) {
      targetContainer = findGoalContainer(over.id as string, baseGoals) || targetContainer
    }
    
    if (!activeContainer || !targetContainer) {
      return
    }

    // 跨栏拖拽 - 实时移动目标
    if (activeContainer !== targetContainer && 
        isValidCrossColumnMove(activeContainer, targetContainer)) {

      setDragPreviewGoals((prevGoals: Record<string, Goal[]> | null) => {
        const currentGoals = prevGoals || containerGoals
        
        const activeItems = currentGoals[activeContainer]
        const targetItems = currentGoals[targetContainer]
        const activeGoal = activeItems.find((goal: Goal) => goal.id === active.id)
        
        if (!activeGoal) return currentGoals

        // 计算插入位置
        let insertIndex = 0
        if (over.id !== targetContainer) {
          insertIndex = targetItems.findIndex((goal: Goal) => goal.id === over.id)
          if (insertIndex === -1) {
            insertIndex = targetItems.length
          }
        } else {
          insertIndex = targetItems.length
        }

        // 创建新的容器状态
        const newGoals = {
          ...currentGoals,
          [activeContainer]: activeItems.filter((goal: Goal) => goal.id !== active.id),
          [targetContainer]: [
            ...targetItems.slice(0, insertIndex),
            activeGoal,
            ...targetItems.slice(insertIndex)
          ]
        }

        return newGoals
      })
    }
    // 列内排序 - 实时重排序
    else if (activeContainer === targetContainer && over.id !== active.id) {

      setDragPreviewGoals((prevGoals: Record<string, Goal[]> | null) => {
        const currentGoals = prevGoals || containerGoals
        const containerItems = currentGoals[activeContainer]
        
        if (!containerItems || containerItems.length <= 1) {
          return currentGoals
        }

        const activeIndex = containerItems.findIndex((goal: Goal) => goal.id === active.id)
        const overIndex = containerItems.findIndex((goal: Goal) => goal.id === over.id)
        
        if (activeIndex === -1 || overIndex === -1 || activeIndex === overIndex) {
          return currentGoals
        }

        const reorderedItems = arrayMove(containerItems, activeIndex, overIndex)

        const newGoals = {
          ...currentGoals,
          [activeContainer]: reorderedItems
        }

        return newGoals
      })
    }
  }, [containerGoals, dragPreviewGoals, viewType])

  // 拖拽结束处理
  const handleDragEnd = useCallback(async ({ active, over }: DragEndEvent) => {
    const activeGoalId = active.id as string
    
    setActiveGoalId(null)
    
    if (!dragPreviewGoals || !over) {
      setDragPreviewGoals(null)
      return
    }

    const previewGoals = dragPreviewGoals
    const originalActiveContainer = findGoalContainer(activeGoalId, containerGoals)
    const previewActiveContainer = findGoalContainer(activeGoalId, previewGoals)
    
    if (!originalActiveContainer) {
      setDragPreviewGoals(null)
      return
    }

    try {
      // 跨栏移动 - 更新时间字段并重新排序
      if (originalActiveContainer !== previewActiveContainer && previewActiveContainer) {
        const goal = containerGoals[originalActiveContainer].find((t: Goal) => t.id === activeGoalId)
        if (goal) {
          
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
          
          // 更新目标的时间字段
          const timeFieldUpdates = updateGoalTimeFields(goal, previewActiveContainer, referenceDate)
          await updateGoal(activeGoalId, timeFieldUpdates)
          
          // 重新排序目标列
          const targetColumnGoals = previewGoals[previewActiveContainer]
          const now = new Date()
          const reorderUpdates = targetColumnGoals.map((t: Goal, index: number) =>
            updateGoal(t.id, { 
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
          
          if (viewType === 'calendar') {
            // Calendar视图：按实际容器ID切换为 custom
            console.log('📊 Calendar: 调用updateColumnSort', {
              containerId: previewActiveContainer,
              sortType: 'custom',
              direction: 'asc'
            })
            if (updateContainerSort) {
              updateContainerSort(previewActiveContainer, 'custom', 'asc')
            }
          } else if (columnIndex !== null) {
            // 其他视图：使用原有逻辑
            const columnName = getColumnName(columnIndex, previewActiveContainer)
            console.log('📊 其他视图: 调用排序更新', { columnName, viewType })
            if (updateViewSort && viewType !== 'dashboard') {
              updateViewSort(`${viewType}View` as keyof ViewSortStates, columnName, 'custom', 'asc')
            } else if (updateColumnSort) {
              // 仅仪表板使用固定列键
              const isDashboardKey = (name: string): name is keyof ColumnSortStates =>
                name === 'day' || name === 'week' || name === 'month' || name === 'year' || name === 'monthGoals'
              if (isDashboardKey(columnName)) {
                updateColumnSort(columnName, 'custom', 'asc')
              }
            }
          }
        }
      }
      // 列内排序 - 更新customOrder
      else if (originalActiveContainer === previewActiveContainer) {
        const originalOrder = containerGoals[originalActiveContainer]
        const previewOrder = previewGoals[originalActiveContainer]
        
        // 检查顺序是否真的发生了变化
        const orderChanged = originalOrder.length !== previewOrder.length || 
                           originalOrder.some((goal: Goal, index: number) => 
                             goal.id !== previewOrder[index]?.id
                           )
        
        if (orderChanged) {
          
          // 批量更新customOrder
          const now = new Date()
          const updates = previewOrder.map((goal: Goal, index: number) =>
            updateGoal(goal.id, { 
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
          
          if (viewType === 'calendar') {
            // Calendar视图：按实际容器ID切换为 custom
            console.log('📊 Calendar: 列内排序调用updateColumnSort', {
              containerId: originalActiveContainer,
              sortType: 'custom',
              direction: 'asc'
            })
            if (updateContainerSort) {
              updateContainerSort(originalActiveContainer, 'custom', 'asc')
            }
          } else if (columnIndex !== null) {
            // 其他视图：使用原有逻辑
            const columnName = getColumnName(columnIndex, originalActiveContainer)
            console.log('📊 其他视图: 列内排序调用', { columnName, viewType })
            if (updateViewSort && viewType !== 'dashboard') {
              updateViewSort(`${viewType}View` as keyof ViewSortStates, columnName, 'custom', 'asc')
            } else if (updateColumnSort) {
              const isDashboardKey = (name: string): name is keyof ColumnSortStates =>
                name === 'day' || name === 'week' || name === 'month' || name === 'year' || name === 'monthGoals'
              if (isDashboardKey(columnName)) {
                updateColumnSort(columnName, 'custom', 'asc')
              }
            }
          }
        }
      }
    } catch (error) {
      console.error(`${viewType}View: Failed to persist drag changes:`, error)
    } finally {
      setDragPreviewGoals(null)
    }
  }, [
    containerGoals, dragPreviewGoals, viewType, updateGoal, currentDate, 
    timeSlices, getColumnIndexFromContainerId, getColumnName, 
    updateViewSort, updateColumnSort
  ])

  // 获取活动目标用于DragOverlay
  const activeGoal = useMemo(() => {
    if (!activeGoalId) return null
    
    const goalsToSearch = previewContainerGoals
    for (const goals of Object.values(goalsToSearch)) {
      const goal = (goals as Goal[]).find((t: Goal) => t.id === activeGoalId)
      if (goal) return goal
    }
    return null
  }, [activeGoalId, previewContainerGoals])

  // 拖拽动画配置
  const dropAnimation: DropAnimation = {
    ...defaultDropAnimation,
    duration: 150,
  }

  return {
    previewContainerGoals,
    activeGoalId,
    activeGoal,
    dropAnimation,
    handleDragStart,
    handleDragOver,
    handleDragEnd
  }
}
