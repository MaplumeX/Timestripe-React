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
import { formatYear } from '../../utils/dateUtils'
import { matchesTimeContext } from '../../utils/taskTimeUtils'
import { reorderTasks } from '../../utils/taskSorting'
import {
  generateYearsViewContainerIds,
  findTaskContainerInSingleView,
  isValidSingleViewCrossColumnMove,
  updateTaskTimeFieldsForYearsView
} from '../../utils/singleViewCrossColumnDrag'

export const YearsView: React.FC = () => {
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear() + 1) // Position current year in second column
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null)
  const { yearTasks, updateTask } = useData()
  const { dateDisplayMode } = useSettings()
  
  
  const getYearData = (year: number) => {
    const tasksForYear = yearTasks.filter(task => {
      // 只显示根任务（没有父任务的任务），子任务通过TaskItem递归渲染
      if (task.parentId) return false
      
      // 使用计划时间匹配逻辑
      return matchesTimeContext(task, new Date(year, 0, 1), 'year')
    })
    
    // 按创建时间排序
    tasksForYear.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
    
    return { tasksForYear }
  }
  
  // Calculate years to display
  const getAllYears = () => {
    const years = []
    const startYearNum = Math.max(new Date().getFullYear() - 10, currentYear - 2) // Start 2 years before current
    
    for (let i = 0; i < 5; i++) { // Show 5 years total
      const year = startYearNum + i
      if (year >= new Date().getFullYear() - 10 && year <= new Date().getFullYear() + 10) {
        years.push(year)
      }
    }
    return years
  }

  const allYears = getAllYears()

  // 拖拽传感器配置
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  // 生成容器IDs
  const containerIds = useMemo(() => {
    const ids = generateYearsViewContainerIds(allYears)
    console.log('YearsView container IDs:', Object.keys(ids))
    return ids
  }, [allYears])

  // 组织容器任务数据
  const containerTasks = useMemo(() => {
    const tasks: Record<string, any[]> = {}
    
    // 为每个年容器收集任务
    allYears.forEach((year) => {
      const containerId = `single-year-${year}`
      
      const yearTasksFiltered = yearTasks.filter(task => 
        !task.parentId && matchesTimeContext(task, new Date(year, 0, 1), 'year')
      ).sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
      
      tasks[containerId] = yearTasksFiltered
    })
    
    console.log('YearsView container tasks:', tasks)
    return tasks
  }, [allYears, yearTasks])

  // 拖拽开始处理
  const handleDragStart = ({ active }: DragStartEvent) => {
    console.log('YearsView drag started:', active.id)
    setActiveTaskId(active.id as string)
  }

  // 拖拽悬停处理
  const handleDragOver = ({ active, over }: DragOverEvent) => {
    if (!over) return

    const activeContainer = findTaskContainerInSingleView(active.id as string, containerTasks)
    const overContainer = over.id as string
    
    console.log('YearsView drag over:', {
      active: active.id,
      over: over.id,
      activeContainer,
      overContainer
    })

    // 检查是否是跨列移动且有效
    if (activeContainer && 
        activeContainer !== overContainer && 
        isValidSingleViewCrossColumnMove(activeContainer, overContainer)) {
      
      console.log('Valid cross-column move detected in YearsView')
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

    console.log('YearsView drag end - Active container:', activeContainer, 'Over container:', overContainer)

    // 跨列移动
    if (activeContainer !== overContainer && 
        isValidSingleViewCrossColumnMove(activeContainer, overContainer)) {
      
      const task = containerTasks[activeContainer].find(t => t.id === activeTaskId)
      if (!task) {
        setActiveTaskId(null)
        return
      }

      try {
        console.log('Moving task across columns in YearsView:', {
          task: task.title,
          from: activeContainer,
          to: overContainer
        })
        
        // 更新任务的时间字段
        const timeFieldUpdates = updateTaskTimeFieldsForYearsView(task, overContainer)
        console.log('Time field updates:', timeFieldUpdates)
        
        // 更新任务到数据库
        await updateTask(activeTaskId, timeFieldUpdates)
      } catch (error) {
        console.error('Failed to move task across columns in YearsView:', error)
      }
    } 
    // 栏内排序
    else if (activeContainer === overContainer && over.id !== active.id) {
      console.log('Reordering within same container in YearsView:', activeContainer)
      
      const tasksInContainer = containerTasks[activeContainer]
      if (!tasksInContainer || tasksInContainer.length <= 1) {
        console.log('Not enough tasks to reorder in YearsView')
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
        console.log('Reordered tasks in YearsView:', reorderedTasks.map(t => ({ id: t.id, title: t.title })))
        
        // 为重新排序的任务设置新的 createdAt 时间戳来反映新顺序
        const now = new Date()
        const updates = reorderedTasks.map((task, index) => {
          const newTimestamp = new Date(now.getTime() - (reorderedTasks.length - index) * 1000)
          return updateTask(task.id, { createdAt: newTimestamp })
        })

        await Promise.all(updates)
        console.log('Successfully reordered tasks within container in YearsView')
      } catch (error) {
        console.error('Failed to reorder tasks within container in YearsView:', error)
      }
    } else {
      console.log('No action needed in YearsView - same position or invalid move')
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
    setCurrentYear(prev => Math.max(new Date().getFullYear() - 20, prev - 1))
  }

  const goToToday = () => {
    setCurrentYear(new Date().getFullYear() + 1) // Position current year in second column
  }

  const goToNext = () => {
    setCurrentYear(prev => Math.min(new Date().getFullYear() + 10, prev + 1))
  }

  // Check if navigation buttons should be disabled
  const isPrevDisabled = currentYear <= new Date().getFullYear() - 20
  const isNextDisabled = currentYear >= new Date().getFullYear() + 10
  
  // Check if Today button should be disabled (when current year is already in second column)
  const isTodayDisabled = () => {
    const today = new Date()
    const currentYearNum = today.getFullYear()
    
    return currentYear === currentYearNum + 1
  }

  // 拖拽事件处理函数需要根据具体的年份数据来创建
  const YearColumnWithDroppable: React.FC<{ 
    year: number, 
    tasksForYear: any[], 
    isCurrentYear: boolean 
  }> = ({ year, tasksForYear, isCurrentYear }) => {
    const containerId = `single-year-${year}`
    
    // 设置可拖放区域
    const { setNodeRef } = useDroppable({
      id: containerId,
    })

    return (
      <div key={year} className={`time-column ${isCurrentYear ? 'current-year' : ''}`}>
        <div className="column-header">
          <h3>{formatYear(new Date(year, 0, 1), dateDisplayMode)}</h3>
          <span className="date-range">&nbsp;</span>
        </div>
        <div className="column-content">
          <SortableContext 
            items={tasksForYear.map(task => task.id)}
            strategy={verticalListSortingStrategy}
          >
            <div ref={setNodeRef}>
              {tasksForYear.map((task) => (
                <SortableTaskItem key={task.id} id={task.id}>
                  <TaskItem 
                    task={task} 
                    onTaskUpdated={() => {
                      // Force refresh of tasks for this year
                    }}
                    showDate={false}
                  />
                </SortableTaskItem>
              ))}
            </div>
          </SortableContext>
          
          <TaskInput 
            placeholder="Add..."
            defaultDate={new Date(year, 0, 1)}
            horizon="years"
            onTaskCreated={() => {
              // Force refresh of tasks for this year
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
      <div className="years-view">
        <div className="scrollable-columns">
          {allYears.map(year => {
            const { tasksForYear } = getYearData(year)
            const today = new Date()
            const isCurrentYear = year === today.getFullYear()
            
            return (
              <YearColumnWithDroppable
                key={year}
                year={year}
                tasksForYear={tasksForYear}
                isCurrentYear={isCurrentYear}
              />
            )
          })}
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