import React, { useState, useMemo } from 'react'
import { 
  DndContext, 
  closestCenter, 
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
import { SortableContext, verticalListSortingStrategy, sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { useDroppable } from '@dnd-kit/core'
import { useData } from '../../contexts/DataContext'
import { useSettings } from '../../contexts/SettingsContext'
import { TaskInput } from '../common/TaskInput'
import { TaskItem } from '../task/TaskItem'
import { SortableTaskItem } from '../common/SortableTaskItem'
import { ViewNavigation } from '../common/ViewNavigation'
import { WeekColumn } from './WeekColumn'
import { formatDay, formatMonth } from '../../utils/dateUtils'
import { matchesTimeContext, getWeekNumber } from '../../utils/taskTimeUtils'
import { reorderTasks, arrayMove } from '../../utils/taskSorting'
import {
  generateDaysViewContainerIds,
  findTaskContainerInSingleView,
  isValidSingleViewCrossColumnMove,
  updateTaskTimeFieldsForDaysView
} from '../../utils/singleViewCrossColumnDrag'


export const DaysView: React.FC = () => {
  const [currentDate, setCurrentDate] = useState(() => {
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    return tomorrow // Position today in second column
  })
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null)
  const { dayTasks: allDayTasks, weekTasks: allWeekTasks, updateTask } = useData()
  const { dateDisplayMode } = useSettings()
  const today = new Date()
  
  const getDayData = (date: Date) => {
    const tasksForDay = allDayTasks.filter(task => {
      // 只显示根任务（没有父任务的任务），子任务通过TaskItem递归渲染
      if (task.parentId) return false
      
      // 使用计划时间匹配逻辑
      return matchesTimeContext(task, date, 'day')
    })
    
    // 按创建时间排序
    tasksForDay.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    
    return { tasksForDay }
  }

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
      const containerId = `single-day-${dateStr}`
      
      const dayTasks = allDayTasks.filter(task => 
        !task.parentId && matchesTimeContext(task, date, 'day')
      ).sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
      
      tasks[containerId] = dayTasks
    })
    
    // 为周容器收集任务（使用第二天作为参考）
    if (allDays.length > 1) {
      const referenceDay = allDays[1]
      const year = referenceDay.getFullYear()
      const weekNumber = getWeekNumber(referenceDay)
      const weekContainerId = `single-week-in-days-${year}-${weekNumber}`
      
      const weekTasks = allWeekTasks.filter(task => 
        !task.parentId && matchesTimeContext(task, referenceDay, 'week')
      ).sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
      
      tasks[weekContainerId] = weekTasks
    }
    
    console.log('DaysView container tasks:', tasks)
    return tasks
  }, [allDays, allDayTasks, allWeekTasks])

  // 拖拽开始处理
  const handleDragStart = ({ active }: DragStartEvent) => {
    console.log('DaysView drag started:', active.id)
    setActiveTaskId(active.id as string)
  }

  // 拖拽悬停处理 - 借鉴 example 实现实时反馈
  const handleDragOver = ({ active, over }: DragOverEvent) => {
    if (!over) return

    const activeContainer = findTaskContainerInSingleView(active.id as string, containerTasks)
    let overContainer = over.id as string
    
    // 优化容器识别：采用 example 的双重检查策略
    if (!containerTasks.hasOwnProperty(overContainer)) {
      overContainer = findTaskContainerInSingleView(over.id as string, containerTasks) || overContainer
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
        isValidSingleViewCrossColumnMove(activeContainer, overContainer)) {
      
      console.log('Valid cross-column move detected in DaysView - 实时反馈激活')
      
      // TODO: 可以在这里实现实时视觉反馈
      // 例如：显示任务在目标列的预览位置
      // 暂时通过更详细的控制台信息提供反馈
      console.log(`任务将从 ${activeContainer} 移动到 ${overContainer}`)
    }
  }

  // 拖拽结束处理 - 方案2：借鉴Example的简洁处理
  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    // ✅ 移除 async，确保同步处理
    const activeTaskId = active.id as string
    const activeContainer = findTaskContainerInSingleView(activeTaskId, containerTasks)
    
    if (!over || !activeContainer) {
      setActiveTaskId(null)
      return
    }

    // 借鉴 example 的容器识别策略：统一处理逻辑
    let overContainer = over.id as string
    if (!containerTasks.hasOwnProperty(overContainer)) {
      overContainer = findTaskContainerInSingleView(over.id as string, containerTasks) || overContainer
    }

    console.log('DaysView drag end - Active container:', activeContainer, 'Over container:', overContainer)

    // 跨列移动
    if (activeContainer !== overContainer && 
        isValidSingleViewCrossColumnMove(activeContainer, overContainer)) {
      
      const task = containerTasks[activeContainer].find(t => t.id === activeTaskId)
      if (!task) {
        setActiveTaskId(null)
        return
      }

      console.log('Moving task across columns in DaysView:', {
        task: task.title,
        from: activeContainer,
        to: overContainer
      })
      
      // ✅ 立即进行时间字段更新（同步方式）
      const timeFieldUpdates = updateTaskTimeFieldsForDaysView(task, overContainer, allDays)
      console.log('Time field updates:', timeFieldUpdates)
      
      // 🔄 后台持久化（不阻塞UI）
      persistCrossColumnMove(activeTaskId, timeFieldUpdates)
    } 
    // 栏内排序 - ✅ 借鉴 Example 的直接处理方式
    else if (activeContainer === overContainer && over.id !== active.id) {
      console.log('Reordering within same container in DaysView:', activeContainer)
      
      const tasksInContainer = containerTasks[activeContainer]
      if (!tasksInContainer || tasksInContainer.length <= 1) {
        console.log('Not enough tasks to reorder in DaysView')
        setActiveTaskId(null)
        return
      }

      const activeIndex = tasksInContainer.findIndex(task => task.id === activeTaskId)
      const overIndex = tasksInContainer.findIndex(task => task.id === over.id)
      
      if (activeIndex !== overIndex) {
        console.log(`Moving task from index ${activeIndex} to ${overIndex}`)
        
        // ✅ 直接使用 arrayMove，简洁高效
        const reorderedTasks = arrayMove(tasksInContainer, activeIndex, overIndex)
        console.log('Reordered tasks in DaysView:', reorderedTasks.map(t => ({ id: t.id, title: t.title })))
        
        // 🔄 后台持久化任务顺序（不阻塞UI）
        persistTaskOrder(reorderedTasks)
      }
    } else {
      console.log('No action needed in DaysView - same position or invalid move')
    }

    // ✅ 立即清理状态
    setActiveTaskId(null)
  }

  // 后台持久化函数 - 不阻塞UI的异步操作
  const persistTaskOrder = async (reorderedTasks: any[]) => {
    try {
      const now = new Date()
      const updates = reorderedTasks.map((task, index) => {
        const newTimestamp = new Date(now.getTime() - (reorderedTasks.length - index) * 1000)
        return updateTask(task.id, { createdAt: newTimestamp })
      })
      
      await Promise.all(updates)
      console.log('✅ 栏内排序持久化完成')
    } catch (error) {
      console.error('❌ 栏内排序持久化失败:', error)
    }
  }

  const persistCrossColumnMove = async (taskId: string, timeFieldUpdates: any) => {
    try {
      await updateTask(taskId, timeFieldUpdates)
      console.log('✅ 跨列移动持久化完成')
    } catch (error) {
      console.error('❌ 跨列移动持久化失败:', error)
    }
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

  // 拖拽动画配置
  const dropAnimation: DropAnimation = {
    ...defaultDropAnimation,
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

  // Get week data for the first day (same logic as WeeksView)
  const getWeekDates = (date: Date) => {
    const weekStart = new Date(date)
    // Make Monday the start of week (getDay() returns 0 for Sunday, 1 for Monday, etc.)
    const dayOfWeek = date.getDay()
    const mondayOffset = dayOfWeek === 0 ? -6 : -(dayOfWeek - 1) // If Sunday (0), go back 6 days, otherwise go back (dayOfWeek - 1) days
    weekStart.setDate(date.getDate() + mondayOffset)
    weekStart.setHours(0, 0, 0, 0)
    
    const weekEnd = new Date(weekStart)
    weekEnd.setDate(weekStart.getDate() + 6)
    weekEnd.setHours(23, 59, 59, 999)
    
    return { weekStart, weekEnd }
  }

  // Use second day (index 1) for week context instead of first day
  const referenceDay = allDays.length > 1 ? allDays[1] : allDays[0]
  const { weekStart } = getWeekDates(referenceDay)
  const weekNumber = getWeekNumber(weekStart)
  const currentYear = referenceDay.getFullYear()

  // 拖拽事件处理函数需要根据具体的日期数据来创建
  const DayColumnWithDroppable: React.FC<{ 
    date: Date, 
    tasksForDay: any[], 
    isToday: boolean 
  }> = ({ date, tasksForDay, isToday }) => {
    const dateStr = date.toISOString().split('T')[0]
    const containerId = `single-day-${dateStr}`
    
    // 设置可拖放区域
    const { setNodeRef } = useDroppable({
      id: containerId,
    })

    return (
      <div className={`time-column ${isToday ? 'today-column' : ''}`}>
        <div className="column-header">
          <h3>{formatDay(date, dateDisplayMode)}</h3>
          <span className="date">{formatMonth(date, dateDisplayMode)} {date.getDate()}</span>
        </div>
        <div className="column-content">
          <SortableContext 
            items={tasksForDay.map(task => task.id)}
            strategy={verticalListSortingStrategy}
          >
            <div ref={setNodeRef}>
              {tasksForDay.map((task) => (
                <SortableTaskItem key={task.id} id={task.id}>
                  <TaskItem 
                    task={task} 
                    onTaskUpdated={() => {
                      // Force refresh of tasks for this day
                    }}
                    showDate={false}
                  />
                </SortableTaskItem>
              ))}
            </div>
          </SortableContext>
          
          <TaskInput 
            placeholder="Add..."
            defaultDate={date}
            horizon="days"
            onTaskCreated={() => {
              // Force refresh of tasks for this day
            }}
          />
        </div>
      </div>
    )
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className="days-view">
        <div className="scrollable-columns">
          {allDays.map((date, index) => {
            const { tasksForDay } = getDayData(date)
            const isToday = date.toDateString() === today.toDateString()
            
            return (
              <DayColumnWithDroppable
                key={index}
                date={date}
                tasksForDay={tasksForDay}
                isToday={isToday}
              />
            )
          })}
          
          {/* Week column using same structure as WeeksView */}
          <WeekColumn 
            referenceDate={referenceDay} 
            title={`W${weekNumber}, ${currentYear}`}
            className="week-context-in-days"
            containerId={`single-week-in-days-${currentYear}-${weekNumber}`}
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