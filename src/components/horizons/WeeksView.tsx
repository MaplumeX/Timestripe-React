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
import { MonthColumn } from './MonthColumn'
import { formatMonth } from '../../utils/dateUtils'
import { matchesTimeContext } from '../../utils/taskTimeUtils'
import { reorderTasks } from '../../utils/taskSorting'
import {
  generateWeeksViewContainerIds,
  findTaskContainerInSingleView,
  isValidSingleViewCrossColumnMove,
  updateTaskTimeFieldsForWeeksView
} from '../../utils/singleViewCrossColumnDrag'

export const WeeksView: React.FC = () => {
  // 获取当前真实周数（用于导航定位）
  const getCurrentWeekNumber = () => {
    const today = new Date()
    const startOfYear = new Date(today.getFullYear(), 0, 1)
    
    // Find first Monday of the year
    const firstDayOfWeek = startOfYear.getDay()
    const mondayOffset = firstDayOfWeek === 0 ? -6 : -(firstDayOfWeek - 1)
    const firstMonday = new Date(startOfYear)
    firstMonday.setDate(startOfYear.getDate() + mondayOffset)
    
    // Calculate week number based on Monday start
    const diff = today.getTime() - firstMonday.getTime()
    const days = Math.floor(diff / (1000 * 60 * 60 * 24))
    return Math.floor(days / 7) + 1
  }

  const [currentWeek, setCurrentWeek] = useState(() => {
    return getCurrentWeekNumber() + 1 // Position current week in second column
  })
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear())
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null)
  const { weekTasks, monthTasks, updateTask } = useData()
  const { dateDisplayMode } = useSettings()
  
  
  const getWeekDates = (weekNumber: number, year: number) => {
    const firstDayOfYear = new Date(year, 0, 1)
    // Adjust for Monday as start of week
    const firstDayOfWeek = firstDayOfYear.getDay()
    const mondayOffset = firstDayOfWeek === 0 ? -6 : -(firstDayOfWeek - 1)
    const firstMonday = new Date(firstDayOfYear)
    firstMonday.setDate(firstDayOfYear.getDate() + mondayOffset)
    
    const weekStart = new Date(firstMonday)
    weekStart.setDate(firstMonday.getDate() + (weekNumber - 1) * 7)
    
    const weekEnd = new Date(weekStart)
    weekEnd.setDate(weekStart.getDate() + 6)
    
    return { weekStart, weekEnd }
  }
  
    
  const getWeekData = (weekNumber: number, year: number) => {
    const { weekStart, weekEnd } = getWeekDates(weekNumber, year)
    
    const tasksForWeek = weekTasks.filter(task => {
      // 只显示根任务（没有父任务的任务），子任务通过TaskItem递归渲染
      if (task.parentId) return false
      
      // 使用计划时间匹配逻辑
      return matchesTimeContext(task, weekStart, 'week')
    })
    
    // 按创建时间排序
    tasksForWeek.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    
    return { tasksForWeek, weekStart, weekEnd }
  }
  
  // Calculate weeks to display - support cross-year display
  const getAllWeeks = () => {
    const weeksData = []
    const startWeekNum = currentWeek - 2 // Show 2 weeks before current
    
    for (let i = 0; i < 5; i++) { // Show 5 weeks total
      const weekNumber = startWeekNum + i
      let displayYear = currentYear
      let displayWeek = weekNumber
      
      // Handle cross-year navigation
      if (weekNumber < 1) {
        displayYear = currentYear - 1
        displayWeek = 52 + weekNumber // weekNumber is negative or 0, so this gives us the correct week
      } else if (weekNumber > 52) {
        displayYear = currentYear + 1
        displayWeek = weekNumber - 52
      }
      
      // Check if within allowed year range
      if (displayYear >= 2020 && displayYear <= 2050) {
        weeksData.push({ weekNumber: displayWeek, year: displayYear })
      }
    }
    return weeksData
  }

  const allWeeks = getAllWeeks()

  // 拖拽传感器配置
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  // 生成容器IDs
  const containerIds = useMemo(() => {
    const ids = generateWeeksViewContainerIds(allWeeks)
    console.log('WeeksView container IDs:', Object.keys(ids))
    return ids
  }, [allWeeks])

  // 组织容器任务数据
  const containerTasks = useMemo(() => {
    const tasks: Record<string, any[]> = {}
    
    // 为每个周容器收集任务
    allWeeks.forEach((weekData) => {
      const containerId = `single-week-${weekData.year}-${weekData.weekNumber}`
      const { weekStart } = getWeekDates(weekData.weekNumber, weekData.year)
      
      const weekTasksFiltered = weekTasks.filter(task => 
        !task.parentId && matchesTimeContext(task, weekStart, 'week')
      ).sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
      
      tasks[containerId] = weekTasksFiltered
    })
    
    // 为月容器收集任务（使用第二周作为参考）
    if (allWeeks.length > 1) {
      const referenceWeek = allWeeks[1]
      // 计算该周对应的月份
      const firstDayOfYear = new Date(referenceWeek.year, 0, 1)
      const firstDayOfWeek = firstDayOfYear.getDay()
      const mondayOffset = firstDayOfWeek === 0 ? -6 : -(firstDayOfWeek - 1)
      const firstMonday = new Date(firstDayOfYear)
      firstMonday.setDate(firstDayOfYear.getDate() + mondayOffset)
      
      const weekStart = new Date(firstMonday)
      weekStart.setDate(firstMonday.getDate() + (referenceWeek.weekNumber - 1) * 7)
      const month = weekStart.getMonth() + 1
      const monthContainerId = `single-month-in-weeks-${referenceWeek.year}-${month}`
      
      const monthTasksFiltered = monthTasks.filter(task => 
        !task.parentId && matchesTimeContext(task, weekStart, 'month')
      ).sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
      
      tasks[monthContainerId] = monthTasksFiltered
    }
    
    console.log('WeeksView container tasks:', tasks)
    return tasks
  }, [allWeeks, weekTasks, monthTasks])

  // 拖拽开始处理
  const handleDragStart = ({ active }: DragStartEvent) => {
    console.log('WeeksView drag started:', active.id)
    setActiveTaskId(active.id as string)
  }

  // 拖拽悬停处理
  const handleDragOver = ({ active, over }: DragOverEvent) => {
    if (!over) return

    const activeContainer = findTaskContainerInSingleView(active.id as string, containerTasks)
    const overContainer = over.id as string
    
    console.log('WeeksView drag over:', {
      active: active.id,
      over: over.id,
      activeContainer,
      overContainer
    })

    // 检查是否是跨列移动且有效
    if (activeContainer && 
        activeContainer !== overContainer && 
        isValidSingleViewCrossColumnMove(activeContainer, overContainer)) {
      
      console.log('Valid cross-column move detected in WeeksView')
    }
  }

  // 拖拽结束处理
  const handleDragEnd = async ({ active, over }: DragEndEvent) => {
    const activeTaskId = active.id as string
    const activeContainer = findTaskContainerInSingleView(activeTaskId, containerTasks)
    
    if (!over || !activeContainer) {
      setActiveTaskId(null)
      return
    }

    // 尝试将over.id作为容器ID，如果不是则查找任务所属容器
    let overContainer = over.id as string
    
    // 检查over.id是否是有效的容器ID
    if (!containerTasks.hasOwnProperty(overContainer)) {
      // 如果不是容器ID，则查找这个任务ID所属的容器
      overContainer = findTaskContainerInSingleView(over.id as string, containerTasks) || overContainer
    }

    console.log('WeeksView drag end - Active container:', activeContainer, 'Over container:', overContainer)

    // 跨列移动
    if (activeContainer !== overContainer && 
        isValidSingleViewCrossColumnMove(activeContainer, overContainer)) {
      
      const task = containerTasks[activeContainer].find(t => t.id === activeTaskId)
      if (!task) {
        setActiveTaskId(null)
        return
      }

      try {
        console.log('Moving task across columns in WeeksView:', {
          task: task.title,
          from: activeContainer,
          to: overContainer
        })
        
        // 更新任务的时间字段
        const timeFieldUpdates = updateTaskTimeFieldsForWeeksView(task, overContainer, allWeeks)
        console.log('Time field updates:', timeFieldUpdates)
        
        // 更新任务到数据库
        await updateTask(activeTaskId, timeFieldUpdates)
      } catch (error) {
        console.error('Failed to move task across columns in WeeksView:', error)
      }
    } 
    // 栏内排序
    else if (activeContainer === overContainer && over.id !== active.id) {
      console.log('Reordering within same container in WeeksView:', activeContainer)
      
      const tasksInContainer = containerTasks[activeContainer]
      if (!tasksInContainer || tasksInContainer.length <= 1) {
        console.log('Not enough tasks to reorder in WeeksView')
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
        console.log('Reordered tasks in WeeksView:', reorderedTasks.map(t => ({ id: t.id, title: t.title })))
        
        // 为重新排序的任务设置新的 createdAt 时间戳来反映新顺序
        const now = new Date()
        const updates = reorderedTasks.map((task, index) => {
          const newTimestamp = new Date(now.getTime() - (reorderedTasks.length - index) * 1000)
          return updateTask(task.id, { createdAt: newTimestamp })
        })

        await Promise.all(updates)
        console.log('Successfully reordered tasks within container in WeeksView')
      } catch (error) {
        console.error('Failed to reorder tasks within container in WeeksView:', error)
      }
    } else {
      console.log('No action needed in WeeksView - same position or invalid move')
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

  // 拖拽动画配置
  const dropAnimation: DropAnimation = {
    ...defaultDropAnimation,
  }

  const goToPrev = () => {
    if (currentWeek <= 1) {
      if (currentYear > 2020) {
        setCurrentYear(prev => prev - 1)
        setCurrentWeek(52) // 跳到上一年的最后一周
      }
    } else {
      setCurrentWeek(prev => prev - 1)
    }
  }

  const goToToday = () => {
    setCurrentYear(new Date().getFullYear())
    const currentWeekNum = getCurrentWeekNumber()
    setCurrentWeek(currentWeekNum + 1) // Position current week in second column
  }

  const goToNext = () => {
    if (currentWeek >= 52) {
      if (currentYear < 2050) {
        setCurrentYear(prev => prev + 1)
        setCurrentWeek(1) // 跳到下一年的第一周
      }
    } else {
      setCurrentWeek(prev => prev + 1)
    }
  }

  // Check if navigation buttons should be disabled
  const isPrevDisabled = currentYear <= 2020 && currentWeek <= 1
  const isNextDisabled = currentYear >= 2050 && currentWeek >= 52
  
  // Check if Today button should be disabled (when current week is already in second column)
  const isTodayDisabled = () => {
    const today = new Date()
    const currentWeekNum = getCurrentWeekNumber()
    const currentYearNum = today.getFullYear()
    
    return currentYear === currentYearNum && currentWeek === currentWeekNum + 1
  }

  
  // 判断某个日期范围是否包含今天（类似Days View的简单判断）
  const isCurrentWeek = (weekStart: Date, weekEnd: Date) => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    
    const start = new Date(weekStart)
    start.setHours(0, 0, 0, 0)
    
    const end = new Date(weekEnd)
    end.setHours(23, 59, 59, 999)
    
    return today >= start && today <= end
  }

  // Get second week's start date for month context (index 1)
  const secondWeekInfo = allWeeks.length > 1 ? allWeeks[1] : allWeeks[0]
  const secondWeekData = secondWeekInfo ? getWeekData(secondWeekInfo.weekNumber, secondWeekInfo.year) : null
  const secondWeekStart = secondWeekData?.weekStart

  // 拖拽事件处理函数需要根据具体的周数据来创建
  const WeekColumnWithDroppable: React.FC<{ 
    weekData: { weekNumber: number; year: number }, 
    tasksForWeek: any[], 
    weekStart: Date, 
    weekEnd: Date, 
    isCurrent: boolean 
  }> = ({ weekData, tasksForWeek, weekStart, weekEnd, isCurrent }) => {
    const containerId = `single-week-${weekData.year}-${weekData.weekNumber}`
    
    // 设置可拖放区域
    const { setNodeRef } = useDroppable({
      id: containerId,
    })

    return (
      <div key={`${weekData.year}-${weekData.weekNumber}`} className={`time-column ${isCurrent ? 'current-week' : ''}`}>
        <div className="column-header">
          <h3>W{weekData.weekNumber}, {weekData.year}</h3>
          <span className="date-range">
            {formatMonth(weekStart, dateDisplayMode)} {weekStart.getDate()} – {formatMonth(weekEnd, dateDisplayMode)} {weekEnd.getDate()}
          </span>
        </div>
        <div className="column-content">
          <SortableContext 
            items={tasksForWeek.map(task => task.id)}
            strategy={verticalListSortingStrategy}
          >
            <div ref={setNodeRef}>
              {tasksForWeek.map((task) => (
                <SortableTaskItem key={task.id} id={task.id}>
                  <TaskItem 
                    task={task} 
                    onTaskUpdated={() => {
                      // Force refresh of tasks for this week
                    }}
                  />
                </SortableTaskItem>
              ))}
            </div>
          </SortableContext>
          
          <TaskInput 
            placeholder="Add..."
            defaultDate={weekStart}
            horizon="weeks"
            onTaskCreated={() => {
              // Force refresh of tasks for this week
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
      <div className="weeks-view">
        <div className="scrollable-columns">
          {allWeeks.map((weekData) => {
            const { tasksForWeek, weekStart, weekEnd } = getWeekData(weekData.weekNumber, weekData.year)
            const isCurrent = isCurrentWeek(weekStart, weekEnd)
            
            return (
              <WeekColumnWithDroppable
                key={`${weekData.year}-${weekData.weekNumber}`}
                weekData={weekData}
                tasksForWeek={tasksForWeek}
                weekStart={weekStart}
                weekEnd={weekEnd}
                isCurrent={isCurrent}
              />
            )
          })}
          
          {/* Month column using same structure as MonthsView */}
          {secondWeekStart && (
            <MonthColumn 
              referenceDate={secondWeekStart} 
              className="month-context-in-weeks"
              containerId={(() => {
                const referenceWeek = allWeeks.length > 1 ? allWeeks[1] : allWeeks[0]
                const firstDayOfYear = new Date(referenceWeek.year, 0, 1)
                const firstDayOfWeek = firstDayOfYear.getDay()
                const mondayOffset = firstDayOfWeek === 0 ? -6 : -(firstDayOfWeek - 1)
                const firstMonday = new Date(firstDayOfYear)
                firstMonday.setDate(firstDayOfYear.getDate() + mondayOffset)
                
                const weekStart = new Date(firstMonday)
                weekStart.setDate(firstMonday.getDate() + (referenceWeek.weekNumber - 1) * 7)
                const month = weekStart.getMonth() + 1
                return `single-month-in-weeks-${referenceWeek.year}-${month}`
              })()} 
            />
          )}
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