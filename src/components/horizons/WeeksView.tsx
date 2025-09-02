import React, { useState, useMemo, useCallback } from 'react'
import {
  DndContext,
  closestCorners,
  DragEndEvent,
  DragStartEvent,
  DragOverEvent,
  DragOverlay,
  DropAnimation,
  defaultDropAnimation,
  useSensors,
  useSensor,
  PointerSensor,
  KeyboardSensor
} from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { useData } from '../../contexts/DataContext'
import { useSettings } from '../../contexts/SettingsContext'
import { Task } from '../../types'
import { ViewNavigation } from '../common/ViewNavigation'
import { WeekColumn } from './WeekColumn'
import { MonthColumn } from './MonthColumn'
import { TaskDragOverlay } from '../common/TaskDragOverlay'
import {
  findTaskContainer,
  isValidCrossColumnMove,
  updateTaskTimeFields
} from '../../utils/crossColumnDrag'
import { matchesTimeContext, getWeekStart, getWeekNumber } from '../../utils/taskTimeUtils'
import { sortTasksByField, SortType, arrayMove } from '../../utils/taskSorting'

export const WeeksView: React.FC = () => {
  const { weekTasks, monthTasks, updateTask, refreshData } = useData()
  const { viewSortStates, updateViewSort } = useSettings()  // 使用视图级排序状态
  const [currentDate, setCurrentDate] = useState(new Date())
  const [dragPreviewTasks, setDragPreviewTasks] = useState<Record<string, Task[]> | null>(null)
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null)

  // 时间导航逻辑
  const navigation = useMemo(() => {
    const isPrevDisabled = currentDate.getFullYear() <= 2020 && currentDate.getMonth() === 0 && currentDate.getDate() <= 7
    const isNextDisabled = currentDate.getFullYear() >= 2050 && currentDate.getMonth() >= 11 && currentDate.getDate() >= 24
    const today = new Date()
    const currentWeekStart = getWeekStart(currentDate)
    const todayWeekStart = getWeekStart(today)
    const isTodayDisabled = currentWeekStart.getTime() === todayWeekStart.getTime()

    return {
      currentDate,
      goToPrev: () => {
        setCurrentDate(prevDate => {
          const newDate = new Date(prevDate)
          newDate.setDate(prevDate.getDate() - 7)
          return newDate.getFullYear() >= 2020 ? newDate : prevDate
        })
      },
      goToToday: () => setCurrentDate(new Date()),
      goToNext: () => {
        setCurrentDate(prevDate => {
          const newDate = new Date(prevDate)
          newDate.setDate(prevDate.getDate() + 7)
          return newDate.getFullYear() <= 2050 ? newDate : prevDate
        })
      },
      isPrevDisabled,
      isNextDisabled,
      isTodayDisabled
    }
  }, [currentDate])

  // 生成容器IDs
  const containerIds = useMemo(() => {
    const ids: Record<string, string> = {}
    
    // 生成5周的容器ID，当前周在第二列（offset=1）
    for (let i = 0; i < 5; i++) {
      const offset = (i - 1) * 7  // -7, 0, 7, 14, 21天
      const date = new Date(currentDate)
      date.setDate(currentDate.getDate() + offset)
      
      const year = date.getFullYear()
      const weekNumber = getWeekNumber(date)
      ids[`week-${i}`] = `week-${year}-${weekNumber}`
    }
    
    // Month 上下文列
    const year = currentDate.getFullYear()
    const month = currentDate.getMonth() + 1
    ids.month = `month-${year}-${month}`
    
    console.log('WeeksView Generated container IDs:', ids)
    return ids
  }, [currentDate])

  // 生成时间片数据
  const timeSlices = useMemo(() => {
    const slices = []
    
    for (let i = 0; i < 5; i++) {
      const offset = (i - 1) * 7  // -7, 0, 7, 14, 21天
      const date = new Date(currentDate)
      date.setDate(currentDate.getDate() + offset)
      
      const weekNumber = getWeekNumber(date)
      const year = date.getFullYear()
      
      // 判断是否是当前周
      const today = new Date()
      const startOfWeek = getWeekStart(date)
      const endOfWeek = new Date(startOfWeek)
      endOfWeek.setDate(startOfWeek.getDate() + 6)
      endOfWeek.setHours(23, 59, 59, 999)
      const isCurrent = today >= startOfWeek && today <= endOfWeek
      
      slices.push({
        id: `week-${i}`,
        containerId: containerIds[`week-${i}`],
        date: new Date(date),
        label: `W${weekNumber}, ${year}`,
        isCurrent
      })
    }
    
    return slices
  }, [currentDate, containerIds])

  // Month 上下文列数据
  const monthContextColumn = useMemo(() => {
    return {
      id: 'month-context',
      containerId: containerIds.month,
      date: new Date(currentDate),
      label: currentDate.toLocaleDateString('zh-CN', { 
        year: 'numeric', 
        month: 'short'
      })
    }
  }, [currentDate, containerIds])

  // 容器任务数据（按照HorizonsDashboard模式重构）
  const containerTasks: Record<string, Task[]> = useMemo(() => {
    // 如果存在拖拽预览状态，使用预览数据
    if (dragPreviewTasks) {
      console.log('WeeksView: Using drag preview tasks:', dragPreviewTasks)
      return dragPreviewTasks
    }
    
    const tasks: Record<string, Task[]> = {}
    
    // 按照视图级排序状态处理每个时间片的任务
    timeSlices.forEach((slice, index) => {
      const filteredTasks = weekTasks.filter(task => 
        !task.parentId && matchesTimeContext(task, slice.date, 'week')
      )
      
      // 使用视图级排序状态
      const columnName = `week${index}` as keyof typeof viewSortStates.weeksView
      const sortConfig = viewSortStates.weeksView[columnName]
      const sortedTasks = sortTasksByField(filteredTasks, sortConfig.type, sortConfig.direction)
      tasks[slice.containerId] = sortedTasks
    })
    
    // 处理Month上下文列的任务
    const monthTasks_filtered = monthTasks.filter(task => 
      !task.parentId && matchesTimeContext(task, monthContextColumn.date, 'month')
    )
    const monthSortConfig = viewSortStates.weeksView.monthContext
    const sortedMonthTasks = sortTasksByField(monthTasks_filtered, monthSortConfig.type, monthSortConfig.direction)
    tasks[monthContextColumn.containerId] = sortedMonthTasks
    
    console.log('WeeksView: Container tasks computed with view-level sorting:', tasks)
    return tasks
  }, [weekTasks, monthTasks, timeSlices, monthContextColumn, dragPreviewTasks, viewSortStates.weeksView])

  // 排序状态变更处理函数（按照HorizonsDashboard模式重构）
  const handleSortChange = useCallback(async (
    columnIndex: number | 'monthContext', 
    sortType: SortType, 
    direction: SortDirection
  ) => {
    // 确定列名称
    const columnName = columnIndex === 'monthContext' ? 'monthContext' : `week${columnIndex}`
    
    // 立即更新排序状态显示
    updateViewSort('weeksView', columnName, sortType, direction)
    
    // 特殊处理自定义排序
    if (sortType === 'custom') {
      // 获取对应容器的任务
      let containerId: string
      if (columnIndex === 'monthContext') {
        containerId = monthContextColumn.containerId
      } else {
        containerId = timeSlices[columnIndex].containerId
      }
      
      const currentTasks = containerTasks[containerId] || []
      
      if (currentTasks.length > 0) {
        console.log(`WeeksView切换到自定义排序，为列${columnName}的${currentTasks.length}个任务设置customOrder`)
        
        try {
          const updatePromises = currentTasks.map((task: Task, index: number) => 
            updateTask(task.id, {
              customOrder: (index + 1) * 100,
              updatedAt: new Date()
            })
          )
          
          await Promise.all(updatePromises)
          console.log(`WeeksView: 列${columnName}自定义排序字段设置完成`)
          await refreshData()
        } catch (error) {
          console.error('WeeksView: 设置自定义排序失败:', error)
        }
      }
    }
  }, [containerTasks, timeSlices, monthContextColumn, updateTask, refreshData, updateViewSort])

  // 拖拽传感器配置
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  // 拖拽开始处理
  const handleDragStart = useCallback(({ active }: DragStartEvent) => {
    console.log('WeeksView drag started:', active.id)
    setActiveTaskId(active.id as string)
    // 初始化预览状态为当前状态的深拷贝
    const previewState: Record<string, Task[]> = {}
    Object.keys(containerTasks).forEach(key => {
      previewState[key] = [...containerTasks[key]]
    })
    setDragPreviewTasks(previewState)
    console.log('WeeksView: Drag preview state initialized')
  }, [containerTasks])

  // 拖拽悬停处理（实时DOM更新版本）
  const handleDragOver = useCallback(({ active, over }: DragOverEvent) => {
    if (!over) return

    const baseTasks = dragPreviewTasks || containerTasks
    const activeContainer = findTaskContainer(active.id as string, baseTasks)
    let overContainer = over.id as string
    
    // 优化容器识别：先检查是否是容器ID，再查找任务所属容器
    if (!baseTasks.hasOwnProperty(overContainer)) {
      overContainer = findTaskContainer(over.id as string, baseTasks) || overContainer
    }
    
    console.log('WeeksView drag over - Real-time update:', {
      active: active.id,
      over: over.id,
      activeContainer,
      overContainer,
      isContainerDrop: baseTasks.hasOwnProperty(overContainer)
    })

    if (!activeContainer || !overContainer) {
      return
    }

    // 跨栏拖拽 - 实时移动任务
    if (activeContainer !== overContainer && 
        isValidCrossColumnMove(activeContainer, overContainer)) {
      
      console.log('WeeksView: Real-time cross-column move:', {
        from: activeContainer,
        to: overContainer
      })

      setDragPreviewTasks((prevTasks: Record<string, Task[]> | null) => {
        const currentTasks = prevTasks || containerTasks
        
        // 找到被拖拽的任务
        const activeItems = currentTasks[activeContainer]
        const overItems = currentTasks[overContainer]
        const activeTask = activeItems.find((task: Task) => task.id === active.id)
        
        if (!activeTask) return currentTasks

        // 计算插入位置
        let overIndex = 0
        if (over.id !== overContainer) {
          overIndex = overItems.findIndex((task: Task) => task.id === over.id)
          if (overIndex === -1) {
            overIndex = overItems.length
          }
        } else {
          overIndex = overItems.length
        }

        // 创建新的容器状态 - 实时移动任务
        const newTasks = {
          ...currentTasks,
          [activeContainer]: activeItems.filter((task: Task) => task.id !== active.id),
          [overContainer]: [
            ...overItems.slice(0, overIndex),
            activeTask,
            ...overItems.slice(overIndex)
          ]
        }

        console.log('WeeksView: Cross-column drag preview update:', {
          task: activeTask.title,
          from: activeContainer,
          to: overContainer,
          overIndex
        })
        return newTasks
      })
    }
    // 列内排序 - 实时重排序
    else if (activeContainer === overContainer && over.id !== active.id) {
      console.log('WeeksView: Real-time within-column reorder:', activeContainer)

      setDragPreviewTasks((prevTasks: Record<string, Task[]> | null) => {
        const currentTasks = prevTasks || containerTasks
        const containerItems = currentTasks[activeContainer]
        
        if (!containerItems || containerItems.length <= 1) {
          return currentTasks
        }

        // 使用 arrayMove 进行重排序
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

        console.log('WeeksView: Real-time reorder updated:', {
          container: activeContainer,
          activeIndex,
          overIndex,
          reorderedCount: reorderedItems.length
        })
        return newTasks
      })
    }
  }, [containerTasks, dragPreviewTasks])

  // 拖拽结束处理
  const handleDragEnd = async ({ active, over }: DragEndEvent) => {
    const activeTaskId = active.id as string
    
    console.log('WeeksView drag end - Finalizing changes:', {
      active: activeTaskId,
      over: over?.id,
      hasPreviewState: !!dragPreviewTasks
    })
    
    setActiveTaskId(null)
    
    // 如果没有预览状态或没有有效放置目标，直接退出
    if (!dragPreviewTasks || !over) {
      console.log('WeeksView: No preview changes to persist')
      setDragPreviewTasks(null)
      return
    }

    // 获取实际的原始数据（不包含预览状态）
    const getOriginalTasks = () => {
      const tasks: Record<string, Task[]> = {}
      
      timeSlices.forEach(slice => {
        const filteredTasks = weekTasks.filter(task => 
          !task.parentId && matchesTimeContext(task, slice.date, 'week')
        )
        const sortType = getContainerSort(slice.containerId)
        const sortedTasks = sortTasksByField(filteredTasks, sortType, 'asc')
        tasks[slice.containerId] = sortedTasks
      })
      
      const monthTasks_filtered = monthTasks.filter(task => 
        !task.parentId && matchesTimeContext(task, monthContextColumn.date, 'month')
      )
      const monthSortType = getContainerSort(monthContextColumn.containerId)
      const sortedMonthTasks = sortTasksByField(monthTasks_filtered, monthSortType, 'asc')
      tasks[monthContextColumn.containerId] = sortedMonthTasks
      
      return tasks
    }

    const originalTasks = getOriginalTasks()
    const previewTasks = dragPreviewTasks
    
    const originalActiveContainer = findTaskContainer(activeTaskId, originalTasks)
    const previewActiveContainer = findTaskContainer(activeTaskId, previewTasks)
    
    if (!originalActiveContainer) {
      console.log('WeeksView: Cannot find original container for task:', activeTaskId)
      setDragPreviewTasks(null)
      return
    }

    try {
      // 跨栏移动 - 更新时间字段并重新排序整个目标列
      if (originalActiveContainer !== previewActiveContainer && previewActiveContainer) {
        const task = originalTasks[originalActiveContainer].find((t: Task) => t.id === activeTaskId)
        if (task) {
          console.log('WeeksView: Persisting cross-column move:', {
            task: task.title,
            from: originalActiveContainer,
            to: previewActiveContainer
          })
          
          // 解析目标容器的参考日期
          let referenceDate = currentDate
          if (previewActiveContainer.startsWith('week-')) {
            const parts = previewActiveContainer.replace('week-', '').split('-')
            const year = parseInt(parts[0])
            const weekNumber = parseInt(parts[1])
            
            // 计算该周的开始日期作为参考
            const firstDayOfYear = new Date(year, 0, 1)
            const firstDayOfWeek = firstDayOfYear.getDay()
            const mondayOffset = firstDayOfWeek === 0 ? -6 : -(firstDayOfWeek - 1)
            const firstMonday = new Date(firstDayOfYear)
            firstMonday.setDate(firstDayOfYear.getDate() + mondayOffset)
            referenceDate = new Date(firstMonday)
            referenceDate.setDate(firstMonday.getDate() + (weekNumber - 1) * 7)
          } else if (previewActiveContainer.startsWith('month-')) {
            // Month容器使用当前选中的日期作为参考
            referenceDate = currentDate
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
          updateContainerSort(previewActiveContainer, 'custom')
          
          console.log('WeeksView: Cross-column move persisted successfully')
        }
      }
      // 列内排序 - 更新customOrder
      else if (originalActiveContainer === previewActiveContainer) {
        const originalOrder = originalTasks[originalActiveContainer]
        const previewOrder = previewTasks[originalActiveContainer]
        
        // 检查顺序是否真的发生了变化
        const orderChanged = originalOrder.length !== previewOrder.length || 
                           originalOrder.some((task: Task, index: number) => 
                             task.id !== previewOrder[index]?.id
                           )
        
        if (orderChanged) {
          console.log('WeeksView: Persisting within-column reorder:', originalActiveContainer)
          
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
          updateContainerSort(originalActiveContainer, 'custom')
          
          console.log('WeeksView: Within-column reorder persisted successfully')
        } else {
          console.log('WeeksView: No actual order change detected')
        }
      }
    } catch (error) {
      console.error('WeeksView: Failed to persist drag changes:', error)
    } finally {
      // 清空预览状态
      setDragPreviewTasks(null)
      console.log('WeeksView: Drag operation completed, preview state cleared')
    }
  }

  // 获取活动任务用于DragOverlay
  const activeTask = useMemo(() => {
    if (!activeTaskId) return null
    
    for (const tasks of Object.values(containerTasks)) {
      const task = (tasks as Task[]).find((t: Task) => t.id === activeTaskId)
      if (task) return task
    }
    return null
  }, [activeTaskId, containerTasks])

  // 拖拽动画配置 - 统一150ms流畅动画
  const dropAnimation: DropAnimation = {
    ...defaultDropAnimation,
    duration: 150,
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className="weeks-view">
        <div className="scrollable-columns">
          {timeSlices.map((timeSlice, index) => {
            const columnName = `week${index}` as keyof typeof viewSortStates.weeksView
            const sortConfig = viewSortStates.weeksView[columnName]
            
            return (
              <WeekColumn
                key={timeSlice.id}
                referenceDate={timeSlice.date}
                title={timeSlice.label}
                containerId={timeSlice.containerId}
                tasks={containerTasks[timeSlice.containerId]}
                className={timeSlice.isCurrent ? 'current-week' : ''}
                sortType={sortConfig.type}
                sortDirection={sortConfig.direction}
                onSortChange={(sortType, direction) => handleSortChange(index, sortType, direction)}
              />
            )
          })}
          
          {/* Month column as context */}
          <MonthColumn 
            referenceDate={monthContextColumn.date} 
            className="month-context-in-weeks"
            containerId={monthContextColumn.containerId}
            tasks={containerTasks[monthContextColumn.containerId]}
            sortType={viewSortStates.weeksView.monthContext.type}
            sortDirection={viewSortStates.weeksView.monthContext.direction}
            onSortChange={(sortType, direction) => handleSortChange('monthContext', sortType, direction)}
          />
        </div>

        <ViewNavigation
          onPrev={navigation.goToPrev}
          onToday={navigation.goToToday}
          onNext={navigation.goToNext}
          todayLabel="Today"
          prevDisabled={navigation.isPrevDisabled}
          nextDisabled={navigation.isNextDisabled}
          todayDisabled={navigation.isTodayDisabled}
        />
      </div>
      
      <TaskDragOverlay 
        activeTask={activeTask}
        dropAnimation={dropAnimation}
      />
    </DndContext>
  )
}