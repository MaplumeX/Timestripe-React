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
import { formatMonth, formatYear } from '../../utils/dateUtils'
import { YearColumn } from './YearColumn'
import { matchesTimeContext } from '../../utils/taskTimeUtils'
import { reorderTasks } from '../../utils/taskSorting'
import {
  generateMonthsViewContainerIds,
  findTaskContainerInSingleView,
  isValidSingleViewCrossColumnMove,
  updateTaskTimeFieldsForMonthsView
} from '../../utils/singleViewCrossColumnDrag'

export const MonthsView: React.FC = () => {
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth() + 1) // Position current month in second column
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear())
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null)
  const { monthTasks, yearTasks, updateTask } = useData()
  const { dateDisplayMode } = useSettings()
  
  

  
  const getMonthData = (monthIndex: number, year: number) => {
    const tasksForMonth = monthTasks.filter(task => {
      // 只显示根任务（没有父任务的任务），子任务通过TaskItem递归渲染
      if (task.parentId) return false
      
      // 使用计划时间匹配逻辑
      return matchesTimeContext(task, new Date(year, monthIndex, 1), 'month')
    })
    
    // 按创建时间排序
    tasksForMonth.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    
    return { tasksForMonth }
  }
  
  // Calculate months to display - support cross-year display
  const getAllMonths = () => {
    const monthsData = []
    const startMonthNum = currentMonth - 2 // Show 2 months before current
    
    for (let i = 0; i < 5; i++) { // Show 5 months total
      const monthIndex = startMonthNum + i
      let displayYear = currentYear
      let displayMonth = monthIndex
      
      // Handle cross-year navigation
      if (monthIndex < 0) {
        displayYear = currentYear - 1
        displayMonth = 12 + monthIndex // monthIndex is negative, so this gives us the correct month
      } else if (monthIndex >= 12) {
        displayYear = currentYear + 1
        displayMonth = monthIndex - 12
      }
      
      // Check if within allowed year range
      if (displayYear >= 2020 && displayYear <= 2050) {
        monthsData.push({ monthIndex: displayMonth, year: displayYear })
      }
    }
    return monthsData
  }

  const allMonths = getAllMonths()

  // 拖拽传感器配置
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  // 生成容器IDs
  const containerIds = useMemo(() => {
    const ids = generateMonthsViewContainerIds(allMonths)
    console.log('MonthsView container IDs:', Object.keys(ids))
    return ids
  }, [allMonths])

  // 组织容器任务数据
  const containerTasks = useMemo(() => {
    const tasks: Record<string, any[]> = {}
    
    // 为每个月容器收集任务
    allMonths.forEach((monthData) => {
      const month = monthData.monthIndex + 1 // 转换为1-12
      const containerId = `single-month-${monthData.year}-${month}`
      
      const monthTasksFiltered = monthTasks.filter(task => 
        !task.parentId && matchesTimeContext(task, new Date(monthData.year, monthData.monthIndex, 1), 'month')
      ).sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
      
      tasks[containerId] = monthTasksFiltered
    })
    
    // 为年容器收集任务（使用第二月作为参考）
    if (allMonths.length > 1) {
      const referenceMonth = allMonths[1]
      const yearContainerId = `single-year-in-months-${referenceMonth.year}`
      
      const yearTasksFiltered = yearTasks.filter(task => 
        !task.parentId && matchesTimeContext(task, new Date(referenceMonth.year, 0, 1), 'year')
      ).sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
      
      tasks[yearContainerId] = yearTasksFiltered
    }
    
    console.log('MonthsView container tasks:', tasks)
    return tasks
  }, [allMonths, monthTasks, yearTasks])

  // 拖拽开始处理
  const handleDragStart = ({ active }: DragStartEvent) => {
    console.log('MonthsView drag started:', active.id)
    setActiveTaskId(active.id as string)
  }

  // 拖拽悬停处理
  const handleDragOver = ({ active, over }: DragOverEvent) => {
    if (!over) return

    const activeContainer = findTaskContainerInSingleView(active.id as string, containerTasks)
    const overContainer = over.id as string
    
    console.log('MonthsView drag over:', {
      active: active.id,
      over: over.id,
      activeContainer,
      overContainer
    })

    // 检查是否是跨列移动且有效
    if (activeContainer && 
        activeContainer !== overContainer && 
        isValidSingleViewCrossColumnMove(activeContainer, overContainer)) {
      
      console.log('Valid cross-column move detected in MonthsView')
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

    console.log('MonthsView drag end - Active container:', activeContainer, 'Over container:', overContainer)

    // 跨列移动
    if (activeContainer !== overContainer && 
        isValidSingleViewCrossColumnMove(activeContainer, overContainer)) {
      
      const task = containerTasks[activeContainer].find(t => t.id === activeTaskId)
      if (!task) {
        setActiveTaskId(null)
        return
      }

      try {
        console.log('Moving task across columns in MonthsView:', {
          task: task.title,
          from: activeContainer,
          to: overContainer
        })
        
        // 更新任务的时间字段
        const timeFieldUpdates = updateTaskTimeFieldsForMonthsView(task, overContainer, allMonths)
        console.log('Time field updates:', timeFieldUpdates)
        
        // 更新任务到数据库
        await updateTask(activeTaskId, timeFieldUpdates)
      } catch (error) {
        console.error('Failed to move task across columns in MonthsView:', error)
      }
    } 
    // 栏内排序
    else if (activeContainer === overContainer && over.id !== active.id) {
      console.log('Reordering within same container in MonthsView:', activeContainer)
      
      const tasksInContainer = containerTasks[activeContainer]
      if (!tasksInContainer || tasksInContainer.length <= 1) {
        console.log('Not enough tasks to reorder in MonthsView')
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
        console.log('Reordered tasks in MonthsView:', reorderedTasks.map(t => ({ id: t.id, title: t.title })))
        
        // 为重新排序的任务设置新的 createdAt 时间戳来反映新顺序
        const now = new Date()
        const updates = reorderedTasks.map((task, index) => {
          const newTimestamp = new Date(now.getTime() - (reorderedTasks.length - index) * 1000)
          return updateTask(task.id, { createdAt: newTimestamp })
        })

        await Promise.all(updates)
        console.log('Successfully reordered tasks within container in MonthsView')
      } catch (error) {
        console.error('Failed to reorder tasks within container in MonthsView:', error)
      }
    } else {
      console.log('No action needed in MonthsView - same position or invalid move')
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
    if (currentMonth <= 0) {
      if (currentYear > 2020) {
        setCurrentYear(prev => prev - 1)
        setCurrentMonth(11) // 跳到上一年的12月
      }
    } else {
      setCurrentMonth(prev => prev - 1)
    }
  }

  const goToToday = () => {
    setCurrentYear(new Date().getFullYear())
    setCurrentMonth(new Date().getMonth() + 1) // Position current month in second column
  }

  const goToNext = () => {
    if (currentMonth >= 11) {
      if (currentYear < 2050) {
        setCurrentYear(prev => prev + 1)
        setCurrentMonth(0) // 跳到下一年的1月
      }
    } else {
      setCurrentMonth(prev => prev + 1)
    }
  }

  // Check if navigation buttons should be disabled
  const isPrevDisabled = currentYear <= 2020 && currentMonth <= 0
  const isNextDisabled = currentYear >= 2050 && currentMonth >= 11
  
  // Check if Today button should be disabled (when current month is already in second column)
  const isTodayDisabled = () => {
    const today = new Date()
    const currentMonthNum = today.getMonth()
    const currentYearNum = today.getFullYear()
    
    return currentYear === currentYearNum && currentMonth === currentMonthNum + 1
  }

  // Get second month's date for year context (index 1)
  const secondMonthData = allMonths.length > 1 ? allMonths[1] : allMonths[0]
  const secondMonthDate = secondMonthData ? new Date(secondMonthData.year, secondMonthData.monthIndex, 1) : new Date()

  // 拖拽事件处理函数需要根据具体的月份数据来创建
  const MonthColumnWithDroppable: React.FC<{ 
    monthData: { monthIndex: number; year: number }, 
    tasksForMonth: any[], 
    isCurrentMonth: boolean 
  }> = ({ monthData, tasksForMonth, isCurrentMonth }) => {
    const month = monthData.monthIndex + 1 // 转换为1-12
    const containerId = `single-month-${monthData.year}-${month}`
    
    // 设置可拖放区域
    const { setNodeRef } = useDroppable({
      id: containerId,
    })

    return (
      <div key={`${monthData.year}-${monthData.monthIndex}`} className={`time-column ${isCurrentMonth ? 'current-month' : ''}`}>
        <div className="column-header">
          <h3>{formatMonth(new Date(monthData.year, monthData.monthIndex), dateDisplayMode)}</h3>
          <span className="date-range">{formatYear(new Date(monthData.year, monthData.monthIndex), dateDisplayMode)}</span>
        </div>
        <div className="column-content">
          <SortableContext 
            items={tasksForMonth.map(task => task.id)}
            strategy={verticalListSortingStrategy}
          >
            <div ref={setNodeRef}>
              {tasksForMonth.map((task) => (
                <SortableTaskItem key={task.id} id={task.id}>
                  <TaskItem 
                    task={task} 
                    onTaskUpdated={() => {
                      // Force refresh of tasks for this month
                    }}
                    showDate={false}
                  />
                </SortableTaskItem>
              ))}
            </div>
          </SortableContext>
          
          <TaskInput 
            placeholder="Add..."
            defaultDate={new Date(monthData.year, monthData.monthIndex, 1)}
            horizon="months"
            onTaskCreated={() => {
              // Force refresh of tasks for this month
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
      <div className="months-view">
        <div className="scrollable-columns">
          {allMonths.map((monthData) => {
            const { tasksForMonth } = getMonthData(monthData.monthIndex, monthData.year)
            const today = new Date()
            const isCurrentMonth = monthData.monthIndex === today.getMonth() && monthData.year === today.getFullYear()
            
            return (
              <MonthColumnWithDroppable
                key={`${monthData.year}-${monthData.monthIndex}`}
                monthData={monthData}
                tasksForMonth={tasksForMonth}
                isCurrentMonth={isCurrentMonth}
              />
            )
          })}
          
          {/* Year column using same structure as YearsView */}
          <YearColumn 
            referenceDate={secondMonthDate} 
            className="year-context-in-months"
            containerId={(() => {
              const referenceMonth = allMonths.length > 1 ? allMonths[1] : allMonths[0]
              return `single-year-in-months-${referenceMonth.year}`
            })()} 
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