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
import { ViewNavigation } from '../common/ViewNavigation'
import { DayColumn } from './DayColumn'
import { WeekColumn } from './WeekColumn'
import { matchesTimeContext, getWeekNumber } from '../../utils/taskTimeUtils'
import { reorderTasks, sortTasksByField, SortType } from '../../utils/taskSorting'
import {
  findTaskContainer,
  isValidCrossColumnMove,
  updateTaskTimeFields
} from '../../utils/crossColumnDrag'


export const DaysView: React.FC = () => {
  const [currentDate, setCurrentDate] = useState(() => {
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    return tomorrow // Position today in second column
  })
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null)
  const { dayTasks: allDayTasks, weekTasks: allWeekTasks, updateTask, refreshData } = useData()
  const { getContainerSort, updateContainerSort } = useSettings()
  const today = new Date()

  // Calculate days to display (current date and some surrounding days)
  const getAllDays = () => {
    const days = []
    const startDate = new Date(currentDate)
    startDate.setDate(currentDate.getDate() - 2) // Show 2 days before current
    
    for (let i = 0; i < 5; i++) { // Show 5 days total
      const date = new Date(startDate)
      date.setDate(startDate.getDate() + i)
      
      // Ensure we stay within year boundaries
      if (date >= new Date(2020, 0, 1) && date <= new Date(2050, 11, 31)) {
        days.push(date)
      }
    }
    
    // If we don't have enough days due to boundaries, adjust
    while (days.length < 5) {
      const lastDate: Date = days[days.length - 1]
      const nextDate: Date = new Date(lastDate)
      nextDate.setDate(lastDate.getDate() + 1)
      
      if (nextDate <= new Date(2050, 11, 31)) {
        days.push(nextDate)
      } else {
        break
      }
    }
    
    return days
  }

  const allDays = getAllDays()

  // 拖拽传感器配置
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  // 组织容器任务数据
  const containerTasks = useMemo(() => {
    const tasks: Record<string, any[]> = {}
    
    // 为每个日期容器收集任务
    allDays.forEach((date) => {
      const dateStr = date.toISOString().split('T')[0]
      const containerId = `day-${dateStr}`
      
      const dayTasks = allDayTasks.filter(task => 
        !task.parentId && matchesTimeContext(task, date, 'day')
      )
      const sortedDayTasks = sortTasksByField(dayTasks, getContainerSort(containerId), 'asc')
      
      tasks[containerId] = sortedDayTasks
    })
    
    // 为周容器收集任务（使用第二天作为参考）
    if (allDays.length > 1) {
      const referenceDay = allDays[1]
      const year = referenceDay.getFullYear()
      const weekNumber = getWeekNumber(referenceDay)
      const weekContainerId = `week-${year}-${weekNumber}`
      
      const weekTasks = allWeekTasks.filter(task => 
        !task.parentId && matchesTimeContext(task, referenceDay, 'week')
      )
      const sortedWeekTasks = sortTasksByField(weekTasks, getContainerSort(weekContainerId), 'asc')
      
      tasks[weekContainerId] = sortedWeekTasks
    }
    
    console.log('DaysView container tasks:', tasks)
    return tasks
  }, [allDays, allDayTasks, allWeekTasks, getContainerSort])

  // 排序状态变更处理函数（支持自定义排序的特殊处理）
  const handleSortChange = useCallback(async (containerId: string, sortType: SortType) => {
    // 特殊处理自定义排序：先为当前顺序设置customOrder，保持视觉顺序不变
    if (sortType === 'custom') {
      const targetTasks = containerTasks[containerId] || []
      
      if (targetTasks.length > 0) {
        console.log(`DaysView切换到自定义排序，为容器${containerId}的${targetTasks.length}个任务设置customOrder`)
        
        try {
          // 为当前显示顺序的任务批量设置customOrder
          const updatePromises = targetTasks.map((task, index) => 
            updateTask(task.id, {
              customOrder: (index + 1) * 100,  // 100, 200, 300...
              updatedAt: new Date()
            })
          )
          
          await Promise.all(updatePromises)
          console.log(`DaysView 容器${containerId}自定义排序字段设置完成`)
          
          // 刷新数据以反映customOrder的更改
          await refreshData()
        } catch (error) {
          console.error('DaysView设置自定义排序失败:', error)
          return // 失败时不切换排序状态
        }
      }
    }
    
    // 更新排序状态
    updateContainerSort(containerId, sortType)
  }, [updateContainerSort, containerTasks, updateTask, refreshData])

  // 拖拽开始处理（优化版本）
  const handleDragStart = useCallback(({ active }: DragStartEvent) => {
    console.log('DaysView drag started:', active.id)
    setActiveTaskId(active.id as string)
  }, [])

  // 拖拽悬停处理（优化版本）
  const handleDragOver = useCallback(({ active, over }: DragOverEvent) => {
    if (!over) return

    const activeContainer = findTaskContainer(active.id as string, containerTasks)
    let overContainer = over.id as string
    
    // 优化容器识别：先检查是否是容器ID，再查找任务所属容器
    if (!containerTasks.hasOwnProperty(overContainer)) {
      overContainer = findTaskContainer(over.id as string, containerTasks) || overContainer
    }
    
    console.log('DaysView drag over:', {
      active: active.id,
      over: over.id,
      activeContainer,
      overContainer
    })

    // 检查是否是跨列移动且有效
    if (activeContainer && 
        activeContainer !== overContainer && 
        isValidCrossColumnMove(activeContainer, overContainer)) {
      
      console.log('Valid cross-column move detected in DaysView - 实时视觉反馈激活')
      
      // TODO: 这里可以添加实时预览逻辑
      // 例如：高亮目标容器、显示插入指示器等
      // 暂时通过console提供反馈，未来可扩展为视觉效果
    }
  }, [containerTasks])

  // 拖拽结束处理 - 标准实现
  const handleDragEnd = async ({ active, over }: DragEndEvent) => {
    const activeTaskId = active.id as string
    const activeContainer = findTaskContainer(activeTaskId, containerTasks)
    
    if (!over || !activeContainer) {
      setActiveTaskId(null)
      return
    }

    // 容器识别逻辑
    let overContainer = over.id as string
    if (!containerTasks.hasOwnProperty(overContainer)) {
      overContainer = findTaskContainer(over.id as string, containerTasks) || overContainer
    }

    console.log('DaysView drag end - Active container:', activeContainer, 'Over container:', overContainer)

    // 跨列移动
    if (activeContainer !== overContainer && 
        isValidCrossColumnMove(activeContainer, overContainer)) {
      
      const task = containerTasks[activeContainer].find(t => t.id === activeTaskId)
      if (!task) {
        setActiveTaskId(null)
        return
      }

      try {
        console.log('Moving task across columns in DaysView:', {
          task: task.title,
          from: activeContainer,
          to: overContainer
        })
        
        // 更新任务的时间字段 - 使用统一的函数签名
        // 根据目标容器类型确定参考日期
        let referenceDate: Date
        if (overContainer.startsWith('day-')) {
          // day-2025-08-31 格式，直接提取日期
          const dateStr = overContainer.replace('day-', '')
          referenceDate = new Date(dateStr)
        } else if (overContainer.startsWith('week-')) {
          // week-2025-35 格式，提取年份和周数
          const parts = overContainer.replace('week-', '').split('-')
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
        } else {
          // 默认使用当前日期
          referenceDate = new Date()
        }
        
        const timeFieldUpdates = updateTaskTimeFields(task, overContainer, referenceDate)
        console.log('Time field updates:', timeFieldUpdates)
        
        // 更新任务到数据库
        await updateTask(activeTaskId, timeFieldUpdates)
      } catch (error) {
        console.error('Failed to move task across columns in DaysView:', error)
      }
    } 
    // 栏内排序
    else if (activeContainer === overContainer && over.id !== active.id) {
      console.log('Reordering within same container in DaysView:', activeContainer)
      
      const tasksInContainer = containerTasks[activeContainer]
      if (!tasksInContainer || tasksInContainer.length <= 1) {
        console.log('Not enough tasks to reorder')
        setActiveTaskId(null)
        return
      }

      try {
        // 使用 reorderTasks 工具函数重新排序
        const reorderedTasks = reorderTasks(
          tasksInContainer as any[],
          activeTaskId, 
          over.id as string
        ) as typeof tasksInContainer
        console.log('Reordered tasks in DaysView:', reorderedTasks.map(t => ({ id: t.id, title: t.title })))
        
        // 为重新排序的任务设置 customOrder 字段和更新时间
        const now = new Date()
        const updates = reorderedTasks.map((task, index) => {
          return updateTask(task.id, { 
            customOrder: (index + 1) * 100,  // 100, 200, 300... 便于后续插入
            updatedAt: now
          })
        })

        await Promise.all(updates)
        console.log('Successfully reordered tasks within container in DaysView, customOrder updated')
        
        // 更新排序状态为自定义排序
        if (activeContainer.startsWith('day-')) {
          updateContainerSort(activeContainer, 'custom')
          console.log('DaysView: Day container sort state changed to custom:', activeContainer)
        } else if (activeContainer.startsWith('week-')) {
          updateContainerSort(activeContainer, 'custom')
          console.log('DaysView: Week container sort state changed to custom:', activeContainer)
        }
      } catch (error) {
        console.error('Failed to reorder tasks within container in DaysView:', error)
      }
    } else {
      console.log('No action needed in DaysView - same position or invalid move')
    }

    setActiveTaskId(null)
  }


  // 获取活动任务用于DragOverlay
  const activeTask = useMemo(() => {
    if (!activeTaskId) return null
    
    for (const tasks of Object.values(containerTasks)) {
      const task = tasks.find(t => t.id === activeTaskId)
      if (task) return task
    }
    return null
  }, [activeTaskId, containerTasks])

  // 拖拽动画配置 - 统一150ms流畅动画
  const dropAnimation: DropAnimation = {
    ...defaultDropAnimation,
    duration: 150,
  }

  const goToPrev = () => {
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
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    setCurrentDate(tomorrow) // Position today in second column
  }

  const goToNext = () => {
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

  // Check if navigation buttons should be disabled
  const isPrevDisabled = currentDate <= new Date(2020, 0, 1)
  const isNextDisabled = currentDate >= new Date(2050, 11, 31)
  
  // Check if Today button should be disabled (when today is already in second column)
  const isTodayDisabled = () => {
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    
    const currentDateNormalized = new Date(currentDate)
    currentDateNormalized.setHours(0, 0, 0, 0)
    
    const tomorrowNormalized = new Date(tomorrow)
    tomorrowNormalized.setHours(0, 0, 0, 0)
    
    return currentDateNormalized.toDateString() === tomorrowNormalized.toDateString()
  }

  // Use second day (index 1) for week context instead of first day
  const referenceDay = allDays.length > 1 ? allDays[1] : allDays[0]
  const weekNumber = getWeekNumber(referenceDay)
  const currentYear = referenceDay.getFullYear()

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className="days-view">
        <div className="scrollable-columns">
          {allDays.map((date, index) => {
            const dateStr = date.toISOString().split('T')[0]
            const containerId = `day-${dateStr}`
            const tasksForDay = containerTasks[containerId] || []
            const isToday = date.toDateString() === today.toDateString()
            
            return (
              <DayColumn
                key={index}
                referenceDate={date}
                containerId={containerId}
                tasks={tasksForDay}
                sortType={getContainerSort(containerId)}
                onSortChange={(sortType) => handleSortChange(containerId, sortType)}
                className={isToday ? 'today-column' : ''}
              />
            )
          })}
          
          {/* Week column using same structure as WeeksView */}
          <WeekColumn 
            referenceDate={referenceDay} 
            title={`W${weekNumber}, ${currentYear}`}
            className="week-context-in-days"
            containerId={`week-${currentYear}-${weekNumber}`}
            tasks={containerTasks[`week-${currentYear}-${weekNumber}`]}
            sortType={getContainerSort(`week-${currentYear}-${weekNumber}`)}
            onSortChange={(sortType) => handleSortChange(`week-${currentYear}-${weekNumber}`, sortType)}
          />
        </div>

        <ViewNavigation
          onPrev={goToPrev}
          onToday={goToToday}
          onNext={goToNext}
          todayLabel="Today"
          prevDisabled={isPrevDisabled}
          nextDisabled={isNextDisabled}
          todayDisabled={isTodayDisabled()}
        />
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