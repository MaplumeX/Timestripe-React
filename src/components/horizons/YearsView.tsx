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
import { YearColumn } from './YearColumn'
import { TaskDragOverlay } from '../common/TaskDragOverlay'
import {
  findTaskContainer,
  isValidCrossColumnMove,
  updateTaskTimeFields
} from '../../utils/crossColumnDrag'
import { matchesTimeContext } from '../../utils/taskTimeUtils'
import { sortTasksByField, SortType, SortDirection, arrayMove } from '../../utils/taskSorting'

export const YearsView: React.FC = () => {
  const { yearTasks, updateTask, refreshData } = useData()
  const { viewSortStates, updateViewSort } = useSettings()  // 使用视图级排序状态
  const [currentDate, setCurrentDate] = useState(new Date())
  const [dragPreviewTasks, setDragPreviewTasks] = useState<Record<string, Task[]> | null>(null)
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null)

  // 时间导航逻辑
  const navigation = useMemo(() => {
    const isPrevDisabled = currentDate.getFullYear() <= 2020
    const isNextDisabled = currentDate.getFullYear() >= 2050
    const today = new Date()
    const isTodayDisabled = currentDate.getFullYear() === today.getFullYear()

    return {
      currentDate,
      goToPrev: () => {
        setCurrentDate(prevDate => {
          const newYear = prevDate.getFullYear() - 1
          return newYear >= 2020 ? new Date(newYear, 0, 1) : prevDate
        })
      },
      goToToday: () => setCurrentDate(new Date()),
      goToNext: () => {
        setCurrentDate(prevDate => {
          const newYear = prevDate.getFullYear() + 1
          return newYear <= 2050 ? new Date(newYear, 0, 1) : prevDate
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
    
    // 生成5年的容器ID，当前年在第二列（offset=1）
    for (let i = 0; i < 5; i++) {
      const offset = i - 1  // -1, 0, 1, 2, 3年
      const year = currentDate.getFullYear() + offset
      ids[`year-${i}`] = `year-${year}`
    }
    
    console.log('YearsView Generated container IDs:', ids)
    return ids
  }, [currentDate])

  // 生成时间片数据
  const timeSlices = useMemo(() => {
    const slices = []
    const today = new Date()
    
    for (let i = 0; i < 5; i++) {
      const offset = i - 1  // -1, 0, 1, 2, 3年
      const year = currentDate.getFullYear() + offset
      const date = new Date(year, 0, 1)
      
      const isCurrentYear = year === today.getFullYear()
      
      slices.push({
        id: `year-${i}`,
        containerId: containerIds[`year-${i}`],
        date: new Date(date),
        label: year.toString(),
        isCurrentYear
      })
    }
    
    return slices
  }, [currentDate, containerIds])

  // 容器任务数据（按照HorizonsDashboard模式重构）
  const containerTasks: Record<string, Task[]> = useMemo(() => {
    // 如果存在拖拽预览状态，使用预览数据
    if (dragPreviewTasks) {
      console.log('YearsView: Using drag preview tasks:', dragPreviewTasks)
      return dragPreviewTasks
    }
    
    const tasks: Record<string, Task[]> = {}
    
    // 按照视图级排序状态处理每个时间片的任务
    timeSlices.forEach((slice, index) => {
      const filteredTasks = yearTasks.filter(task => 
        !task.parentId && matchesTimeContext(task, slice.date, 'year')
      )
      
      // 使用视图级排序状态
      const columnName = `year${index}` as keyof typeof viewSortStates.yearsView
      const sortConfig = viewSortStates.yearsView[columnName]
      const sortedTasks = sortTasksByField(filteredTasks, sortConfig.type, sortConfig.direction)
      tasks[slice.containerId] = sortedTasks
    })
    
    console.log('YearsView: Container tasks computed with view-level sorting:', tasks)
    return tasks
  }, [yearTasks, timeSlices, dragPreviewTasks, viewSortStates.yearsView])

  // 排序状态变更处理函数（按照HorizonsDashboard模式重构）
  const handleSortChange = useCallback(async (
    columnIndex: number, 
    sortType: SortType, 
    direction: SortDirection
  ) => {
    // 确定列名称
    const columnName = `year${columnIndex}`
    
    // 立即更新排序状态显示
    updateViewSort('yearsView', columnName, sortType, direction)
    
    // 特殊处理自定义排序
    if (sortType === 'custom') {
      const containerId = timeSlices[columnIndex].containerId
      const currentTasks = containerTasks[containerId] || []
      
      if (currentTasks.length > 0) {
        console.log(`YearsView切换到自定义排序，为列${columnName}的${currentTasks.length}个任务设置customOrder`)
        
        try {
          // 为当前显示顺序的任务批量设置customOrder
          const updatePromises = currentTasks.map((task: Task, index: number) => 
            updateTask(task.id, {
              customOrder: (index + 1) * 100,  // 100, 200, 300...
              updatedAt: new Date()
            })
          )
          
          await Promise.all(updatePromises)
          console.log(`YearsView: 列${columnName}自定义排序字段设置完成`)
          
          // 刷新数据以反映customOrder的更改
          await refreshData()
        } catch (error) {
          console.error('YearsView: 设置自定义排序失败:', error)
        }
      }
    }
  }, [containerTasks, timeSlices, updateTask, refreshData, updateViewSort])

  // 辅助函数：从容器ID获取列索引
  const getColumnIndexFromContainerId = useCallback((containerId: string): number | null => {
    const sliceIndex = timeSlices.findIndex(slice => slice.containerId === containerId)
    return sliceIndex !== -1 ? sliceIndex : null
  }, [timeSlices])

  // 拖拽传感器配置
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  // 拖拽开始处理
  const handleDragStart = useCallback(({ active }: DragStartEvent) => {
    console.log('YearsView drag started:', active.id)
    setActiveTaskId(active.id as string)
    // 初始化预览状态为当前状态的深拷贝
    const previewState: Record<string, Task[]> = {}
    Object.keys(containerTasks).forEach(key => {
      previewState[key] = [...containerTasks[key]]
    })
    setDragPreviewTasks(previewState)
    console.log('YearsView: Drag preview state initialized')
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
    
    console.log('YearsView drag over - Real-time update:', {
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
      
      console.log('YearsView: Real-time cross-column move:', {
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

        console.log('YearsView: Cross-column drag preview update:', {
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
      console.log('YearsView: Real-time within-column reorder:', activeContainer)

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

        console.log('YearsView: Real-time reorder updated:', {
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
    
    console.log('YearsView drag end - Finalizing changes:', {
      active: activeTaskId,
      over: over?.id,
      hasPreviewState: !!dragPreviewTasks
    })
    
    setActiveTaskId(null)
    
    // 如果没有预览状态或没有有效放置目标，直接退出
    if (!dragPreviewTasks || !over) {
      console.log('YearsView: No preview changes to persist')
      setDragPreviewTasks(null)
      return
    }

    // 获取实际的原始数据（不包含预览状态，使用视图级排序状态）
    const getOriginalTasks = () => {
      const tasks: Record<string, Task[]> = {}
      
      timeSlices.forEach((slice, index) => {
        const filteredTasks = yearTasks.filter(task => 
          !task.parentId && matchesTimeContext(task, slice.date, 'year')
        )
        const columnName = `year${index}` as keyof typeof viewSortStates.yearsView
        const sortConfig = viewSortStates.yearsView[columnName]
        const sortedTasks = sortTasksByField(filteredTasks, sortConfig.type, sortConfig.direction)
        tasks[slice.containerId] = sortedTasks
      })
      
      return tasks
    }

    const originalTasks = getOriginalTasks()
    const previewTasks = dragPreviewTasks
    
    const originalActiveContainer = findTaskContainer(activeTaskId, originalTasks)
    const previewActiveContainer = findTaskContainer(activeTaskId, previewTasks)
    
    if (!originalActiveContainer) {
      console.log('YearsView: Cannot find original container for task:', activeTaskId)
      setDragPreviewTasks(null)
      return
    }

    try {
      // 跨栏移动 - 更新时间字段并重新排序整个目标列
      if (originalActiveContainer !== previewActiveContainer && previewActiveContainer) {
        const task = originalTasks[originalActiveContainer].find((t: Task) => t.id === activeTaskId)
        if (task) {
          console.log('YearsView: Persisting cross-column move:', {
            task: task.title,
            from: originalActiveContainer,
            to: previewActiveContainer
          })
          
          // 解析目标容器的参考日期
          let referenceDate = currentDate
          if (previewActiveContainer.startsWith('year-')) {
            const year = parseInt(previewActiveContainer.replace('year-', ''))
            referenceDate = new Date(year, 0, 1)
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
          
          // 自动切换到自定义排序（使用视图级排序状态）
          const columnIndex = getColumnIndexFromContainerId(previewActiveContainer)
          if (columnIndex !== null) {
            const columnName = `year${columnIndex}`
            updateViewSort('yearsView', columnName, 'custom', 'asc')
          }
          
          console.log('YearsView: Cross-column move persisted successfully')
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
          console.log('YearsView: Persisting within-column reorder:', originalActiveContainer)
          
          // 批量更新customOrder
          const now = new Date()
          const updates = previewOrder.map((task: Task, index: number) =>
            updateTask(task.id, { 
              customOrder: (index + 1) * 100,
              updatedAt: now
            })
          )

          await Promise.all(updates)
          
          // 自动切换到自定义排序（使用视图级排序状态）
          const columnIndex = getColumnIndexFromContainerId(originalActiveContainer)
          if (columnIndex !== null) {
            const columnName = `year${columnIndex}`
            updateViewSort('yearsView', columnName, 'custom', 'asc')
          }
          
          console.log('YearsView: Within-column reorder persisted successfully')
        } else {
          console.log('YearsView: No actual order change detected')
        }
      }
    } catch (error) {
      console.error('YearsView: Failed to persist drag changes:', error)
    } finally {
      // 清空预览状态
      setDragPreviewTasks(null)
      console.log('YearsView: Drag operation completed, preview state cleared')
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
      <div className="years-view">
        <div className="scrollable-columns">
          {timeSlices.map((timeSlice, index) => {
            const columnName = `year${index}` as keyof typeof viewSortStates.yearsView
            const sortConfig = viewSortStates.yearsView[columnName]
            
            return (
              <YearColumn
                key={timeSlice.id}
                referenceDate={timeSlice.date}
                containerId={timeSlice.containerId}
                tasks={containerTasks[timeSlice.containerId]}
                className={timeSlice.isCurrentYear ? 'current-year' : ''}
                sortType={sortConfig.type}
                sortDirection={sortConfig.direction}
                onSortChange={(sortType, direction) => handleSortChange(index, sortType, direction)}
              />
            )
          })}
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