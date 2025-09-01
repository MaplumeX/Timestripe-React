import React, { useState, useMemo, useCallback } from 'react'
import {
  useSensors,
  useSensor,
  PointerSensor,
  KeyboardSensor,
  DndContext,
  closestCorners,
  DragEndEvent,
  DragStartEvent,
  DragOverEvent,
  DragOverlay,
  DropAnimation,
  defaultDropAnimation,
} from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { useData } from '../../contexts/DataContext'
import { useSettings } from '../../contexts/SettingsContext'
import { ActiveView, Task } from '../../types'
import { DayColumn } from './DayColumn'
import { WeekColumn } from './WeekColumn'
import { MonthColumn } from './MonthColumn'
import { YearColumn } from './YearColumn'
import { HoursView } from './HoursView'
import { DaysView } from './DaysView'
import { WeeksView } from './WeeksView'
import { MonthsView } from './MonthsView'
import { YearsView } from './YearsView'
import {
  generateContainerIds,
  findTaskContainer,
  updateTaskTimeFields,
  isValidCrossColumnMove
} from '../../utils/crossColumnDrag'
import { matchesTimeContext } from '../../utils/taskTimeUtils'
import { sortTasksByField, SortType, arrayMove } from '../../utils/taskSorting'

interface HorizonsDashboardProps {
  activeView: ActiveView
}

export const HorizonsDashboard: React.FC<HorizonsDashboardProps> = ({
  activeView
}) => {
  const { dayTasks, weekTasks, monthTasks, yearTasks, updateTask, refreshData } = useData()
  const { columnSortStates, updateColumnSort } = useSettings()
  const [currentDate, setCurrentDate] = useState(new Date())
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null)
  const [dragPreviewTasks, setDragPreviewTasks] = useState<Record<string, Task[]> | null>(null)

  // Helper function to get week start (Monday)
  const getWeekStart = (date: Date) => {
    const weekStart = new Date(date)
    const dayOfWeek = date.getDay()
    const mondayOffset = dayOfWeek === 0 ? -6 : -(dayOfWeek - 1) // If Sunday (0), go back 6 days, otherwise go back (dayOfWeek - 1) days
    weekStart.setDate(date.getDate() + mondayOffset)
    weekStart.setHours(0, 0, 0, 0)
    return weekStart
  }

  // Day Navigation functions
  const goToPrevDay = () => {
    setCurrentDate(prevDate => {
      const newDate = new Date(prevDate)
      newDate.setDate(prevDate.getDate() - 1)
      
      // 添加年份限制
      if (newDate.getFullYear() < 2020) {
        return new Date(2020, 0, 1) // 限制最早到2020年1月1日
      }
      
      return newDate
    })
  }

  const goToToday = () => {
    setCurrentDate(new Date())
  }

  const goToNextDay = () => {
    setCurrentDate(prevDate => {
      const newDate = new Date(prevDate)
      newDate.setDate(prevDate.getDate() + 1)
      
      // 添加年份限制
      if (newDate.getFullYear() > 2050) {
        return new Date(2050, 11, 31) // 限制最晚到2050年12月31日
      }
      
      return newDate
    })
  }

  // Week Navigation functions
  const goToPrevWeek = () => {
    setCurrentDate(prevDate => {
      const currentWeekStart = getWeekStart(prevDate)
      const prevWeekStart = new Date(currentWeekStart)
      prevWeekStart.setDate(currentWeekStart.getDate() - 7)
      
      // 添加年份限制
      if (prevWeekStart.getFullYear() < 2020) {
        return new Date(2020, 0, 1)
      }
      
      return prevWeekStart // Day列切换到前一周的第一天（周一）
    })
  }

  const goToNextWeek = () => {
    setCurrentDate(prevDate => {
      const currentWeekStart = getWeekStart(prevDate)
      const nextWeekStart = new Date(currentWeekStart)
      nextWeekStart.setDate(currentWeekStart.getDate() + 7)
      
      // 添加年份限制
      if (nextWeekStart.getFullYear() > 2050) {
        return new Date(2050, 11, 31)
      }
      
      return nextWeekStart // Day列切换到下一周的第一天（周一）
    })
  }

  // Month Navigation functions
  const goToPrevMonth = () => {
    setCurrentDate(prevDate => {
      const prevMonth = new Date(prevDate.getFullYear(), prevDate.getMonth() - 1, 1)
      
      // 添加年份限制
      if (prevMonth.getFullYear() < 2020) {
        return new Date(2020, 0, 1)
      }
      
      return prevMonth // Day列切换到前一月的第一天
    })
  }

  const goToNextMonth = () => {
    setCurrentDate(prevDate => {
      const nextMonth = new Date(prevDate.getFullYear(), prevDate.getMonth() + 1, 1)
      
      // 添加年份限制
      if (nextMonth.getFullYear() > 2050) {
        return new Date(2050, 11, 31)
      }
      
      return nextMonth // Day列切换到下一月的第一天
    })
  }

  // Year Navigation functions
  const goToPrevYear = () => {
    setCurrentDate(prevDate => {
      const prevYear = new Date(prevDate.getFullYear() - 1, 0, 1)
      
      // 添加年份限制
      if (prevYear.getFullYear() < 2020) {
        return new Date(2020, 0, 1)
      }
      
      return prevYear // Day列切换到前一年的第一天（1月1日）
    })
  }

  const goToNextYear = () => {
    setCurrentDate(prevDate => {
      const nextYear = new Date(prevDate.getFullYear() + 1, 0, 1)
      
      // 添加年份限制
      if (nextYear.getFullYear() > 2050) {
        return new Date(2050, 11, 31)
      }
      
      return nextYear // Day列切换到下一年的第一天（1月1日）
    })
  }

  // 根据容器ID获取列类型的辅助函数
  const getColumnTypeFromContainer = (containerId: string): string | null => {
    if (containerId.includes('day-')) return 'day'
    if (containerId.includes('week-')) return 'week' 
    if (containerId.includes('month-')) return 'month'
    if (containerId.includes('year-')) return 'year'
    return null
  }

  // 生成容器IDs
  const containerIds = useMemo(() => {
    const ids = generateContainerIds(currentDate)
    console.log('Generated container IDs:', ids)
    return ids
  }, [currentDate])

  // 容器任务数据（根据各列排序状态应用排序）
  const containerTasks: Record<string, Task[]> = useMemo(() => {
    // 如果存在拖拽预览状态，使用预览数据
    if (dragPreviewTasks) {
      console.log('Using drag preview tasks:', dragPreviewTasks)
      return dragPreviewTasks
    }
    
    // 否则返回实际数据（现有逻辑保持不变）
    // 按照各列的排序状态对任务进行排序
    const dayTasksFiltered = dayTasks.filter(task => 
      !task.parentId && matchesTimeContext(task, currentDate, 'day')
    )
    const sortedDayTasks = sortTasksByField(dayTasksFiltered, columnSortStates.day, 'asc')

    const weekTasksFiltered = weekTasks.filter(task => 
      !task.parentId && matchesTimeContext(task, currentDate, 'week')
    )
    const sortedWeekTasks = sortTasksByField(weekTasksFiltered, columnSortStates.week, 'asc')

    const monthTasksFiltered = monthTasks.filter(task => 
      !task.parentId && matchesTimeContext(task, currentDate, 'month')
    )
    const sortedMonthTasks = sortTasksByField(monthTasksFiltered, columnSortStates.month, 'asc')

    const yearTasksFiltered = yearTasks.filter(task => 
      !task.parentId && matchesTimeContext(task, currentDate, 'year')
    )
    const sortedYearTasks = sortTasksByField(yearTasksFiltered, columnSortStates.year, 'asc')

    const tasks = {
      [containerIds.day]: sortedDayTasks,
      [containerIds.week]: sortedWeekTasks,
      [containerIds.month]: sortedMonthTasks,
      [containerIds.year]: sortedYearTasks
    }
    
    console.log('Container tasks with column-specific sorting:', tasks)
    return tasks
  }, [dayTasks, weekTasks, monthTasks, yearTasks, currentDate, containerIds, columnSortStates, dragPreviewTasks])

  // 排序状态变更处理函数（支持自定义排序的特殊处理）
  const handleSortChange = useCallback(async (columnType: keyof typeof columnSortStates, sortType: SortType) => {
    // 特殊处理自定义排序：先为当前顺序设置customOrder，保持视觉顺序不变
    if (sortType === 'custom') {
      const containerKey = containerIds[columnType]
      const currentTasks = containerTasks[containerKey] || []
      
      if (currentTasks.length > 0) {
        console.log(`切换到自定义排序，为${columnType}列的${currentTasks.length}个任务设置customOrder`)
        
        try {
          // 为当前显示顺序的任务批量设置customOrder
          const updatePromises = currentTasks.map((task: Task, index: number) => 
            updateTask(task.id, {
              customOrder: (index + 1) * 100,  // 100, 200, 300...
              updatedAt: new Date()
            })
          )
          
          await Promise.all(updatePromises)
          console.log(`${columnType}列自定义排序字段设置完成`)
          
          // 刷新数据以反映customOrder的更改
          await refreshData()
        } catch (error) {
          console.error('设置自定义排序失败:', error)
          return // 失败时不切换排序状态
        }
      }
    }
    
    // 更新排序状态
    updateColumnSort(columnType, sortType)
  }, [updateColumnSort, containerIds, containerTasks, updateTask, refreshData])

  // Check if navigation buttons should be disabled
  const isPrevDisabled = currentDate <= new Date(2020, 0, 1)
  const isNextDisabled = currentDate >= new Date(2050, 11, 31)

  // Helper function to check if Today button should be disabled
  // All navigation levels use the same logic: check if current date is today
  const isTodayDisabled = () => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    
    const currentDateNormalized = new Date(currentDate)
    currentDateNormalized.setHours(0, 0, 0, 0)
    
    return currentDateNormalized.toDateString() === today.toDateString()
  }

  // 拖拽传感器配置
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  // 拖拽开始处理（初始化预览状态版本）
  const handleDragStart = useCallback(({ active }: DragStartEvent) => {
    console.log('Drag started:', active.id)
    setActiveTaskId(active.id as string)
    // 初始化预览状态为当前状态的深拷贝，避免引用污染
    const previewState: Record<string, Task[]> = {}
    Object.keys(containerTasks).forEach(key => {
      previewState[key] = [...containerTasks[key]]  // 深拷贝数组
    })
    setDragPreviewTasks(previewState)
    console.log('Drag preview state initialized with deep copy')
  }, [containerTasks])

  // 拖拽悬停处理（实时DOM更新版本 - 参考Example项目）
  const handleDragOver = useCallback(({ active, over }: DragOverEvent) => {
    if (!over) return

    const baseTasks = dragPreviewTasks || containerTasks
    const activeContainer = findTaskContainer(active.id as string, baseTasks)
    let overContainer = over.id as string
    
    // 优化容器识别：先检查是否是容器ID，再查找任务所属容器
    if (!baseTasks.hasOwnProperty(overContainer)) {
      overContainer = findTaskContainer(over.id as string, baseTasks) || overContainer
    }
    
    console.log('Drag over - Real-time update:', {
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
      
      console.log('Real-time cross-column move:', {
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

        // 计算插入位置 - 采用Example项目的精准算法
        let overIndex = 0
        if (over.id !== overContainer) {
          // 采用Example项目的不匹配查找算法，提升插入位置精准度
          // 原算法: overIndex = overItems.findIndex((task: Task) => task.id === over.id)
          overIndex = overItems.findIndex((task: Task) => task.id !== over?.id)
          if (overIndex === -1) {
            // 如果所有任务都不匹配（理论上不应该发生），插入到末尾
            overIndex = overItems.length
          }
        } else {
          // 如果拖拽到容器上，插入到末尾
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

        if (process.env.NODE_ENV === 'development') {
          console.log('Cross-column drag preview update:', {
            task: activeTask.title,
            from: activeContainer,
            to: overContainer,
            'over.id': over.id,
            'overContainer': overContainer,
            'overItems.length': overItems.length,
            'overItems.map(t => t.title)': overItems.map(t => t.title),
            'calculated overIndex': overIndex,
            algorithm: over.id !== overContainer ? 'Example精准算法(不匹配查找)' : '容器末尾插入'
          })
        }
        return newTasks
      })
    }
    // 列内排序 - 实时重排序（修复版本）
    else if (activeContainer === overContainer && over.id !== active.id) {
      console.log('Real-time within-column reorder:', activeContainer)

      setDragPreviewTasks((prevTasks: Record<string, Task[]> | null) => {
        const currentTasks = prevTasks || containerTasks
        const containerItems = currentTasks[activeContainer]
        
        if (!containerItems || containerItems.length <= 1) {
          return currentTasks
        }

        // 简化排序逻辑，直接使用 arrayMove
        const activeIndex = containerItems.findIndex((task: Task) => task.id === active.id)
        const overIndex = containerItems.findIndex((task: Task) => task.id === over.id)
        
        if (activeIndex === -1 || overIndex === -1 || activeIndex === overIndex) {
          return currentTasks
        }

        // 直接使用 arrayMove 进行重排序（更可靠）
        const reorderedItems = arrayMove(containerItems, activeIndex, overIndex)

        const newTasks = {
          ...currentTasks,
          [activeContainer]: reorderedItems
        }

        console.log('Real-time reorder updated:', {
          container: activeContainer,
          activeIndex,
          overIndex,
          reorderedCount: reorderedItems.length
        })
        return newTasks
      })
    }
  }, [containerTasks, dragPreviewTasks])

  // 拖拽结束处理（简化版本 - 主要负责持久化预览状态）
  const handleDragEnd = async ({ active, over }: DragEndEvent) => {
    const activeTaskId = active.id as string
    
    console.log('Drag end - Finalizing changes:', {
      active: activeTaskId,
      over: over?.id,
      hasPreviewState: !!dragPreviewTasks
    })
    
    setActiveTaskId(null)
    
    // 如果没有预览状态或没有有效放置目标，直接退出
    if (!dragPreviewTasks || !over) {
      console.log('No preview changes to persist')
      setDragPreviewTasks(null)
      return
    }

    // 获取实际的原始数据（不包含预览状态）
    const getOriginalTasks = () => {
      // 手动重新计算原始任务数据，忽略预览状态
      const dayTasksFiltered = dayTasks.filter(task => 
        !task.parentId && matchesTimeContext(task, currentDate, 'day')
      )
      const sortedDayTasks = sortTasksByField(dayTasksFiltered, columnSortStates.day, 'asc')

      const weekTasksFiltered = weekTasks.filter(task => 
        !task.parentId && matchesTimeContext(task, currentDate, 'week')
      )
      const sortedWeekTasks = sortTasksByField(weekTasksFiltered, columnSortStates.week, 'asc')

      const monthTasksFiltered = monthTasks.filter(task => 
        !task.parentId && matchesTimeContext(task, currentDate, 'month')
      )
      const sortedMonthTasks = sortTasksByField(monthTasksFiltered, columnSortStates.month, 'asc')

      const yearTasksFiltered = yearTasks.filter(task => 
        !task.parentId && matchesTimeContext(task, currentDate, 'year')
      )
      const sortedYearTasks = sortTasksByField(yearTasksFiltered, columnSortStates.year, 'asc')

      return {
        [containerIds.day]: sortedDayTasks,
        [containerIds.week]: sortedWeekTasks,
        [containerIds.month]: sortedMonthTasks,
        [containerIds.year]: sortedYearTasks
      }
    }

    const originalTasks = getOriginalTasks()
    const previewTasks = dragPreviewTasks
    
    const originalActiveContainer = findTaskContainer(activeTaskId, originalTasks)
    const previewActiveContainer = findTaskContainer(activeTaskId, previewTasks)
    
    if (!originalActiveContainer) {
      console.log('Cannot find original container for task:', activeTaskId)
      setDragPreviewTasks(null)
      return
    }

    try {
      // 跨栏移动 - 更新时间字段并重新排序整个目标列
      if (originalActiveContainer !== previewActiveContainer && previewActiveContainer) {
        const task = originalTasks[originalActiveContainer].find((t: Task) => t.id === activeTaskId)
        if (task) {
          console.log('Persisting cross-column move:', {
            task: task.title,
            from: originalActiveContainer,
            to: previewActiveContainer,
            'previewTasks[targetContainer].length': previewTasks[previewActiveContainer].length,
            'previewTasks[targetContainer] order': previewTasks[previewActiveContainer].map(t => t.title)
          })
          
          // 更新任务的时间字段
          const timeFieldUpdates = updateTaskTimeFields(task, previewActiveContainer, currentDate)
          await updateTask(activeTaskId, timeFieldUpdates)
          
          // 重新排序目标列，使用与预览相同的逻辑确保一致性
          const targetColumnTasks = previewTasks[previewActiveContainer]
          const now = new Date()
          const reorderUpdates = targetColumnTasks.map((t: Task, index: number) =>
            updateTask(t.id, { 
              customOrder: (index + 1) * 100,
              updatedAt: now
            })
          )
          
          await Promise.all(reorderUpdates)
          
          // 自动切换到自定义排序确保新顺序生效
          const columnType = getColumnTypeFromContainer(previewActiveContainer)
          if (columnType && ['day', 'week', 'month', 'year'].includes(columnType)) {
            updateColumnSort(columnType as keyof typeof columnSortStates, 'custom')
          }
          
          console.log('Cross-column move persisted successfully with consistent ordering')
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
          console.log('Persisting within-column reorder:', originalActiveContainer)
          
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
          const columnType = getColumnTypeFromContainer(originalActiveContainer)
          if (columnType && ['day', 'week', 'month', 'year'].includes(columnType)) {
            updateColumnSort(columnType as keyof typeof columnSortStates, 'custom')
          }
          
          console.log('Within-column reorder persisted successfully')
        } else {
          console.log('No actual order change detected')
        }
      }
    } catch (error) {
      console.error('Failed to persist drag changes:', error)
    } finally {
      // 清空预览状态
      setDragPreviewTasks(null)
      console.log('Drag operation completed, preview state cleared')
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

  const renderDashboardView = () => {
    return (
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
      >
        <div className="horizons-dashboard">
          <div className="dashboard-columns">
            <DayColumn 
              referenceDate={currentDate}
              containerId={containerIds.day}
              onPrev={goToPrevDay}
              onToday={goToToday}
              onNext={goToNextDay}
              prevDisabled={isPrevDisabled}
              nextDisabled={isNextDisabled}
              todayDisabled={isTodayDisabled()}
              sortType={columnSortStates.day}
              onSortChange={(sortType) => handleSortChange('day', sortType)}
              tasks={containerTasks[containerIds.day]}
            />
            <WeekColumn 
              referenceDate={currentDate}
              containerId={containerIds.week}
              onPrev={goToPrevWeek}
              onToday={goToToday}
              onNext={goToNextWeek}
              prevDisabled={isPrevDisabled}
              nextDisabled={isNextDisabled}
              todayDisabled={isTodayDisabled()}
              sortType={columnSortStates.week}
              onSortChange={(sortType) => handleSortChange('week', sortType)}
              tasks={containerTasks[containerIds.week]}
            />
            <MonthColumn 
              referenceDate={currentDate}
              containerId={containerIds.month}
              onPrev={goToPrevMonth}
              onToday={goToToday}
              onNext={goToNextMonth}
              prevDisabled={isPrevDisabled}
              nextDisabled={isNextDisabled}
              todayDisabled={isTodayDisabled()}
              sortType={columnSortStates.month}
              onSortChange={(sortType) => handleSortChange('month', sortType)}
              tasks={containerTasks[containerIds.month]}
            />
            <YearColumn 
              referenceDate={currentDate}
              containerId={containerIds.year}
              onPrev={goToPrevYear}
              onToday={goToToday}
              onNext={goToNextYear}
              prevDisabled={isPrevDisabled}
              nextDisabled={isNextDisabled}
              todayDisabled={isTodayDisabled()}
              sortType={columnSortStates.year}
              onSortChange={(sortType) => handleSortChange('year', sortType)}
              tasks={containerTasks[containerIds.year]}
            />
          </div>
        </div>
        <DragOverlay dropAnimation={dropAnimation}>
          {activeTask ? (
            <div className="task-item" style={{ 
              padding: '6px 1px',
              backgroundColor: activeTask.backgroundColor || '#f1f3f4',
              border: '1px solid transparent',
              borderRadius: '6px',
              cursor: 'grabbing',
              display: 'flex',
              alignItems: 'flex-start',
              minWidth: '200px',
              boxSizing: 'border-box',
              '--task-bg-color': activeTask.backgroundColor || 'transparent'
            } as React.CSSProperties}>
              {/* 拖拽句柄区域 */}
              <div className="drag-handle" style={{ opacity: 1, color: '#374151' }}>
                ⋮⋮
              </div>

              {/* 层级控制占位 */}
              <div className="task-hierarchy-controls">
                <div className="hierarchy-spacer" />
              </div>

              {/* 复选框 */}
              <div className="task-checkbox">
                <input
                  type="checkbox"
                  checked={activeTask.completed}
                  readOnly
                  style={{ pointerEvents: 'none' }}
                />
              </div>
            
              {/* 任务内容 */}
              <div className="task-content" style={{ cursor: 'grabbing' }}>
                <div className="task-title">{activeTask.title}</div>
                {activeTask.description && (
                  <div className="task-description">{activeTask.description}</div>
                )}
              </div>
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    )
  }

  const renderSingleView = () => {
    switch (activeView) {
      case 'hours':
        return <div style={{ display: 'none' }}><HoursView /></div>
      case 'days':
        return <DaysView />
      case 'weeks':
        return <WeeksView />
      case 'months':
        return <MonthsView />
      case 'years':
        return <YearsView />
      default:
        return renderDashboardView()
    }
  }

  return (
    <div className="content-body">
      {activeView === 'dashboard' ? renderDashboardView() : renderSingleView()}
    </div>
  )
}