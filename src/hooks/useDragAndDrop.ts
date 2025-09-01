import { useState, useCallback, useMemo } from 'react'
import {
  useSensors,
  useSensor,
  PointerSensor,
  KeyboardSensor,
  DragEndEvent,
  DragStartEvent,
  DragOverEvent,
  DropAnimation,
  defaultDropAnimation,
} from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { useData } from '../contexts/DataContext'
import { useSettings } from '../contexts/SettingsContext'
import { Task } from '../types'
import { reorderTasks } from '../utils/taskSorting'
import {
  findTaskContainer,
  isValidCrossColumnMove,
  updateTaskTimeFields
} from '../utils/crossColumnDrag'

export interface DragAndDropConfig {
  containerTasks: Record<string, Task[]>
  currentDate: Date
  viewType?: string // 用于日志标识
}

export interface DragAndDropResult {
  activeTaskId: string | null
  activeTask: Task | null
  sensors: ReturnType<typeof useSensors>
  dropAnimation: DropAnimation
  handleDragStart: (event: DragStartEvent) => void
  handleDragOver: (event: DragOverEvent) => void
  handleDragEnd: (event: DragEndEvent) => Promise<void>
}

/**
 * 通用拖拽管理Hook
 * 
 * 统一处理所有时间视图的拖拽逻辑，包括：
 * - 拖拽状态管理
 * - 跨栏拖拽处理
 * - 栏内排序处理
 * - 任务时间字段更新
 * - 自定义排序状态管理
 * 
 * @param config 拖拽配置
 * @returns 拖拽相关的状态和处理函数
 */
export const useDragAndDrop = (config: DragAndDropConfig): DragAndDropResult => {
  const { containerTasks, currentDate, viewType = 'View' } = config
  const { updateTask } = useData()
  const { updateContainerSort } = useSettings()
  
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null)

  // 拖拽传感器配置
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  // 拖拽动画配置 - 统一150ms流畅动画
  const dropAnimation: DropAnimation = {
    ...defaultDropAnimation,
    duration: 150,
  }

  // 获取活动任务
  const activeTask = useMemo(() => {
    if (!activeTaskId) return null
    
    for (const tasks of Object.values(containerTasks)) {
      const task = tasks.find(t => t.id === activeTaskId)
      if (task) return task
    }
    return null
  }, [activeTaskId, containerTasks])

  // 拖拽开始处理
  const handleDragStart = useCallback(({ active }: DragStartEvent) => {
    console.log(`${viewType} drag started:`, active.id)
    setActiveTaskId(active.id as string)
  }, [viewType])

  // 拖拽悬停处理（实时视觉反馈）
  const handleDragOver = useCallback(({ active, over }: DragOverEvent) => {
    if (!over) return

    const activeContainer = findTaskContainer(active.id as string, containerTasks)
    let overContainer = over.id as string
    
    // 优化容器识别：先检查是否是容器ID，再查找任务所属容器
    if (!containerTasks.hasOwnProperty(overContainer)) {
      overContainer = findTaskContainer(over.id as string, containerTasks) || overContainer
    }
    
    console.log(`${viewType} drag over:`, {
      active: active.id,
      over: over.id,
      activeContainer,
      overContainer
    })

    // 检查是否是跨列移动且有效
    if (activeContainer && 
        activeContainer !== overContainer && 
        isValidCrossColumnMove(activeContainer, overContainer)) {
      
      console.log(`Valid cross-column move detected in ${viewType} - 实时视觉反馈激活`)
      
      // TODO: 这里可以添加实时预览逻辑
      // 例如：高亮目标容器、显示插入指示器等
      // 暂时通过console提供反馈，未来可扩展为视觉效果
    }
  }, [containerTasks, viewType])

  // 根据容器ID解析参考日期
  const parseReferenceDate = useCallback((containerId: string): Date => {
    if (containerId.startsWith('day-')) {
      // day-2025-08-31 格式，直接提取日期
      const dateStr = containerId.replace('day-', '')
      return new Date(dateStr)
    } else if (containerId.startsWith('week-')) {
      // week-2025-35 格式，提取年份和周数
      const parts = containerId.replace('week-', '').split('-')
      const year = parseInt(parts[0])
      const weekNumber = parseInt(parts[1])
      // 计算该周的开始日期作为参考
      const firstDayOfYear = new Date(year, 0, 1)
      const firstDayOfWeek = firstDayOfYear.getDay()
      const mondayOffset = firstDayOfWeek === 0 ? -6 : -(firstDayOfWeek - 1)
      const firstMonday = new Date(firstDayOfYear)
      firstMonday.setDate(firstDayOfYear.getDate() + mondayOffset)
      const referenceDate = new Date(firstMonday)
      referenceDate.setDate(firstMonday.getDate() + (weekNumber - 1) * 7)
      return referenceDate
    } else if (containerId.startsWith('month-')) {
      // month-2025-8 格式，提取年份和月份
      const parts = containerId.replace('month-', '').split('-')
      const year = parseInt(parts[0])
      const month = parseInt(parts[1])
      return new Date(year, month - 1, 1) // 月份从0开始
    } else if (containerId.startsWith('year-')) {
      // year-2025 格式，提取年份
      const year = parseInt(containerId.replace('year-', ''))
      return new Date(year, 0, 1) // 年份的开始日期
    } else {
      // 默认使用当前日期
      return new Date(currentDate)
    }
  }, [currentDate])

  // 处理跨栏拖拽
  const handleCrossColumnMove = useCallback(async (
    activeTaskId: string,
    activeContainer: string,
    overContainer: string,
    task: Task
  ) => {
    try {
      console.log(`Moving task across columns in ${viewType}:`, {
        task: task.title,
        from: activeContainer,
        to: overContainer
      })
      
      // 更新任务的时间字段
      const referenceDate = parseReferenceDate(overContainer)
      const timeFieldUpdates = updateTaskTimeFields(task, overContainer, referenceDate)
      console.log('Time field updates:', timeFieldUpdates)
      
      // 更新任务到数据库
      await updateTask(activeTaskId, timeFieldUpdates)
    } catch (error) {
      console.error(`Failed to move task across columns in ${viewType}:`, error)
    }
  }, [viewType, parseReferenceDate, updateTask])

  // 处理栏内排序
  const handleWithinColumnReorder = useCallback(async (
    activeTaskId: string,
    activeContainer: string,
    overId: string,
    tasksInContainer: Task[]
  ) => {
    try {
      console.log(`Reordering within same container in ${viewType}:`, activeContainer)
      
      if (!tasksInContainer || tasksInContainer.length <= 1) {
        console.log('Not enough tasks to reorder')
        return
      }

      // 使用 reorderTasks 工具函数重新排序
      const reorderedTasks = reorderTasks(
        tasksInContainer,
        activeTaskId, 
        overId
      )
      console.log(`Reordered tasks in ${viewType}:`, reorderedTasks.map(t => ({ id: t.id, title: t.title })))
      
      // 为重新排序的任务设置 customOrder 字段和更新时间
      const now = new Date()
      const updates = reorderedTasks.map((task, index) => {
        return updateTask(task.id, { 
          customOrder: (index + 1) * 100,  // 100, 200, 300... 便于后续插入
          updatedAt: now
        })
      })

      await Promise.all(updates)
      console.log(`Successfully reordered tasks within container in ${viewType}, customOrder updated`)
      
      // 更新排序状态为自定义排序
      updateContainerSort(activeContainer, 'custom')
      console.log(`${viewType}: Container sort state changed to custom:`, activeContainer)
    } catch (error) {
      console.error(`Failed to reorder tasks within container in ${viewType}:`, error)
    }
  }, [viewType, updateTask, updateContainerSort])

  // 拖拽结束处理
  const handleDragEnd = useCallback(async ({ active, over }: DragEndEvent) => {
    const activeTaskId = active.id as string
    const activeContainer = findTaskContainer(activeTaskId, containerTasks)
    
    console.log(`${viewType} drag end - Active container:`, activeContainer, 'Over container:', over?.id)
    
    if (!over || !activeContainer) {
      setActiveTaskId(null)
      return
    }

    // 容器识别逻辑
    let overContainer = over.id as string
    if (!containerTasks.hasOwnProperty(overContainer)) {
      overContainer = findTaskContainer(over.id as string, containerTasks) || overContainer
    }

    // 跨列移动
    if (activeContainer !== overContainer && 
        isValidCrossColumnMove(activeContainer, overContainer)) {
      
      const task = containerTasks[activeContainer].find(t => t.id === activeTaskId)
      if (task) {
        await handleCrossColumnMove(activeTaskId, activeContainer, overContainer, task)
      }
    } 
    // 栏内排序
    else if (activeContainer === overContainer && over.id !== active.id) {
      const tasksInContainer = containerTasks[activeContainer]
      await handleWithinColumnReorder(activeTaskId, activeContainer, over.id as string, tasksInContainer)
    } else {
      console.log(`No action needed in ${viewType} - same position or invalid move`)
    }

    setActiveTaskId(null)
  }, [
    containerTasks, 
    viewType, 
    handleCrossColumnMove, 
    handleWithinColumnReorder
  ])

  return {
    activeTaskId,
    activeTask,
    sensors,
    dropAnimation,
    handleDragStart,
    handleDragOver,
    handleDragEnd
  }
}