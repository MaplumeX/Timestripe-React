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
import { MonthColumn } from './MonthColumn'
import { YearColumn } from './YearColumn'
import { TaskDragOverlay } from '../common/TaskDragOverlay'
import {
  findTaskContainer,
  isValidCrossColumnMove,
  updateTaskTimeFields
} from '../../utils/crossColumnDrag'
import { matchesTimeContext } from '../../utils/taskTimeUtils'
import { sortTasksByField, SortType, arrayMove } from '../../utils/taskSorting'

export const MonthsView: React.FC = () => {
  const { monthTasks, yearTasks, updateTask, refreshData } = useData()
  const { viewSortStates, updateViewSort } = useSettings()  // 使用视图级排序状态
  const [currentDate, setCurrentDate] = useState(new Date())
  const [dragPreviewTasks, setDragPreviewTasks] = useState<Record<string, Task[]> | null>(null)
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null)

  // 时间导航逻辑
  const navigation = useMemo(() => {
    const isPrevDisabled = currentDate.getFullYear() <= 2020 && currentDate.getMonth() === 0
    const isNextDisabled = currentDate.getFullYear() >= 2050 && currentDate.getMonth() === 11
    const today = new Date()
    const isTodayDisabled = currentDate.getFullYear() === today.getFullYear() && currentDate.getMonth() === today.getMonth()

    return {
      currentDate,
      goToPrev: () => {
        setCurrentDate(prevDate => {
          const newDate = new Date(prevDate)
          newDate.setMonth(prevDate.getMonth() - 1, 1)
          return newDate.getFullYear() >= 2020 ? newDate : prevDate
        })
      },
      goToToday: () => setCurrentDate(new Date()),
      goToNext: () => {
        setCurrentDate(prevDate => {
          const newDate = new Date(prevDate)
          newDate.setMonth(prevDate.getMonth() + 1, 1)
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
    
    // 生成5个月的容器ID，当前月在第二列（offset=1）
    for (let i = 0; i < 5; i++) {
      const offset = i - 1  // -1, 0, 1, 2, 3月
      const date = new Date(currentDate)
      date.setMonth(currentDate.getMonth() + offset, 1)
      
      const year = date.getFullYear()
      const month = date.getMonth() + 1
      ids[`month-${i}`] = `month-${year}-${month}`
    }
    
    // Year 上下文列
    const year = currentDate.getFullYear()
    ids.year = `year-${year}`
    
    console.log('MonthsView Generated container IDs:', ids)
    return ids
  }, [currentDate])

  // 生成时间片数据
  const timeSlices = useMemo(() => {
    const slices = []
    const today = new Date()
    
    for (let i = 0; i < 5; i++) {
      const offset = i - 1  // -1, 0, 1, 2, 3月
      const date = new Date(currentDate)
      date.setMonth(currentDate.getMonth() + offset, 1)
      
      const isCurrentMonth = date.getMonth() === today.getMonth() && 
                           date.getFullYear() === today.getFullYear()
      
      slices.push({
        id: `month-${i}`,
        containerId: containerIds[`month-${i}`],
        date: new Date(date),
        label: date.toLocaleDateString('zh-CN', { 
          year: 'numeric', 
          month: 'short'
        }),
        isCurrentMonth
      })
    }
    
    return slices
  }, [currentDate, containerIds])

  // Year 上下文列数据
  const yearContextColumn = useMemo(() => {
    return {
      id: 'year-context',
      containerId: containerIds.year,
      date: new Date(currentDate),
      label: currentDate.getFullYear().toString()
    }
  }, [currentDate, containerIds])

  // 容器任务数据（按照HorizonsDashboard模式重构）
  const containerTasks: Record<string, Task[]> = useMemo(() => {
    if (dragPreviewTasks) {
      console.log('MonthsView: Using drag preview tasks:', dragPreviewTasks)
      return dragPreviewTasks
    }
    
    const tasks: Record<string, Task[]> = {}
    
    // 按照视图级排序状态处理每个时间片的任务
    timeSlices.forEach((slice, index) => {
      const filteredTasks = monthTasks.filter(task => 
        !task.parentId && matchesTimeContext(task, slice.date, 'month')
      )
      
      const columnName = `month${index}` as keyof typeof viewSortStates.monthsView
      const sortConfig = viewSortStates.monthsView[columnName]
      const sortedTasks = sortTasksByField(filteredTasks, sortConfig.type, sortConfig.direction)
      tasks[slice.containerId] = sortedTasks
    })
    
    // 处理Year上下文列的任务
    const yearTasks_filtered = yearTasks.filter(task => 
      !task.parentId && matchesTimeContext(task, yearContextColumn.date, 'year')
    )
    const yearSortConfig = viewSortStates.monthsView.yearContext
    const sortedYearTasks = sortTasksByField(yearTasks_filtered, yearSortConfig.type, yearSortConfig.direction)
    tasks[yearContextColumn.containerId] = sortedYearTasks
    
    console.log('MonthsView: Container tasks computed with view-level sorting:', tasks)
    return tasks
  }, [monthTasks, yearTasks, timeSlices, yearContextColumn, dragPreviewTasks, viewSortStates.monthsView])

  // 排序状态变更处理函数（按照HorizonsDashboard模式重构）
  const handleSortChange = useCallback(async (
    columnIndex: number | 'yearContext', 
    sortType: SortType, 
    direction: SortDirection
  ) => {
    const columnName = columnIndex === 'yearContext' ? 'yearContext' : `month${columnIndex}`
    updateViewSort('monthsView', columnName, sortType, direction)
    
    if (sortType === 'custom') {
      let containerId: string
      if (columnIndex === 'yearContext') {
        containerId = yearContextColumn.containerId
      } else {
        containerId = timeSlices[columnIndex].containerId
      }
      
      const currentTasks = containerTasks[containerId] || []
      
      if (currentTasks.length > 0) {
        console.log(`MonthsView切换到自定义排序，为列${columnName}的${currentTasks.length}个任务设置customOrder`)
        
        try {
          const updatePromises = currentTasks.map((task: Task, index: number) => 
            updateTask(task.id, {
              customOrder: (index + 1) * 100,
              updatedAt: new Date()
            })
          )
          
          await Promise.all(updatePromises)
          console.log(`MonthsView: 列${columnName}自定义排序字段设置完成`)
          await refreshData()
        } catch (error) {
          console.error('MonthsView: 设置自定义排序失败:', error)
        }
      }
    }
  }, [containerTasks, timeSlices, yearContextColumn, updateTask, refreshData, updateViewSort])

  // 拖拽传感器配置
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  // 拖拽开始处理
  const handleDragStart = useCallback(({ active }: DragStartEvent) => {
    console.log('MonthsView drag started:', active.id)
    setActiveTaskId(active.id as string)
    // 初始化预览状态为当前状态的深拷贝
    const previewState: Record<string, Task[]> = {}
    Object.keys(containerTasks).forEach(key => {
      previewState[key] = [...containerTasks[key]]
    })
    setDragPreviewTasks(previewState)
    console.log('MonthsView: Drag preview state initialized')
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
    
    console.log('MonthsView drag over - Real-time update:', {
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
      
      console.log('MonthsView: Real-time cross-column move:', {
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

        console.log('MonthsView: Cross-column drag preview update:', {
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
      console.log('MonthsView: Real-time within-column reorder:', activeContainer)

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

        console.log('MonthsView: Real-time reorder updated:', {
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
    
    console.log('MonthsView drag end - Finalizing changes:', {
      active: activeTaskId,
      over: over?.id,
      hasPreviewState: !!dragPreviewTasks
    })
    
    setActiveTaskId(null)
    
    // 如果没有预览状态或没有有效放置目标，直接退出
    if (!dragPreviewTasks || !over) {
      console.log('MonthsView: No preview changes to persist')
      setDragPreviewTasks(null)
      return
    }

    // 获取实际的原始数据（不包含预览状态）
    const getOriginalTasks = () => {
      const tasks: Record<string, Task[]> = {}
      
      timeSlices.forEach(slice => {
        const filteredTasks = monthTasks.filter(task => 
          !task.parentId && matchesTimeContext(task, slice.date, 'month')
        )
        const sortType = getContainerSort(slice.containerId)
        const sortedTasks = sortTasksByField(filteredTasks, sortType, 'asc')
        tasks[slice.containerId] = sortedTasks
      })
      
      const yearTasks_filtered = yearTasks.filter(task => 
        !task.parentId && matchesTimeContext(task, yearContextColumn.date, 'year')
      )
      const yearSortType = getContainerSort(yearContextColumn.containerId)
      const sortedYearTasks = sortTasksByField(yearTasks_filtered, yearSortType, 'asc')
      tasks[yearContextColumn.containerId] = sortedYearTasks
      
      return tasks
    }

    const originalTasks = getOriginalTasks()
    const previewTasks = dragPreviewTasks
    
    const originalActiveContainer = findTaskContainer(activeTaskId, originalTasks)
    const previewActiveContainer = findTaskContainer(activeTaskId, previewTasks)
    
    if (!originalActiveContainer) {
      console.log('MonthsView: Cannot find original container for task:', activeTaskId)
      setDragPreviewTasks(null)
      return
    }

    try {
      // 跨栏移动 - 更新时间字段并重新排序整个目标列
      if (originalActiveContainer !== previewActiveContainer && previewActiveContainer) {
        const task = originalTasks[originalActiveContainer].find((t: Task) => t.id === activeTaskId)
        if (task) {
          console.log('MonthsView: Persisting cross-column move:', {
            task: task.title,
            from: originalActiveContainer,
            to: previewActiveContainer
          })
          
          // 解析目标容器的参考日期
          let referenceDate = currentDate
          if (previewActiveContainer.startsWith('month-')) {
            const parts = previewActiveContainer.replace('month-', '').split('-')
            const year = parseInt(parts[0])
            const month = parseInt(parts[1])
            referenceDate = new Date(year, month - 1, 1) // 月份从0开始
          } else if (previewActiveContainer.startsWith('year-')) {
            // Year容器使用当前选中的日期作为参考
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
          
          console.log('MonthsView: Cross-column move persisted successfully')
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
          console.log('MonthsView: Persisting within-column reorder:', originalActiveContainer)
          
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
          
          console.log('MonthsView: Within-column reorder persisted successfully')
        } else {
          console.log('MonthsView: No actual order change detected')
        }
      }
    } catch (error) {
      console.error('MonthsView: Failed to persist drag changes:', error)
    } finally {
      // 清空预览状态
      setDragPreviewTasks(null)
      console.log('MonthsView: Drag operation completed, preview state cleared')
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
      <div className="months-view">
        <div className="scrollable-columns">
          {timeSlices.map((timeSlice, index) => {
            const columnName = `month${index}` as keyof typeof viewSortStates.monthsView
            const sortConfig = viewSortStates.monthsView[columnName]
            
            return (
              <MonthColumn
                key={timeSlice.id}
                referenceDate={timeSlice.date}
                containerId={timeSlice.containerId}
                tasks={containerTasks[timeSlice.containerId]}
                className={timeSlice.isCurrentMonth ? 'current-month' : ''}
                sortType={sortConfig.type}
                sortDirection={sortConfig.direction}
                onSortChange={(sortType, direction) => handleSortChange(index, sortType, direction)}
              />
            )
          })}
          
          {/* Year column as context */}
          <YearColumn 
            referenceDate={yearContextColumn.date} 
            className="year-context-in-months"
            containerId={yearContextColumn.containerId}
            tasks={containerTasks[yearContextColumn.containerId]}
            sortType={viewSortStates.monthsView.yearContext.type}
            sortDirection={viewSortStates.monthsView.yearContext.direction}
            onSortChange={(sortType, direction) => handleSortChange('yearContext', sortType, direction)}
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