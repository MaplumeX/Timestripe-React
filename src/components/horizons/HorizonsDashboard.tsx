import React, { useState, useMemo } from 'react'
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
import { ActiveView } from '../../types'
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
import { reorderTasks } from '../../utils/taskSorting'

interface HorizonsDashboardProps {
  activeView: ActiveView
}

export const HorizonsDashboard: React.FC<HorizonsDashboardProps> = ({
  activeView
}) => {
  const { loading, error, dayTasks, weekTasks, monthTasks, yearTasks, updateTask } = useData()
  const [currentDate, setCurrentDate] = useState(new Date())
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null)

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

  // 生成容器IDs
  const containerIds = useMemo(() => {
    const ids = generateContainerIds(currentDate)
    console.log('Generated container IDs:', ids)
    return ids
  }, [currentDate])

  // 组织容器任务数据
  const containerTasks = useMemo(() => {
    const dayTasksFiltered = dayTasks.filter(task => 
      !task.parentId && matchesTimeContext(task, currentDate, 'day')
    ).sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())

    const weekTasksFiltered = weekTasks.filter(task => 
      !task.parentId && matchesTimeContext(task, currentDate, 'week')
    ).sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())

    const monthTasksFiltered = monthTasks.filter(task => 
      !task.parentId && matchesTimeContext(task, currentDate, 'month')
    ).sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())

    const yearTasksFiltered = yearTasks.filter(task => 
      !task.parentId && matchesTimeContext(task, currentDate, 'year')
    ).sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())

    const tasks = {
      [containerIds.day]: dayTasksFiltered,
      [containerIds.week]: weekTasksFiltered,
      [containerIds.month]: monthTasksFiltered,
      [containerIds.year]: yearTasksFiltered
    }
    
    console.log('Container tasks:', tasks)
    return tasks
  }, [dayTasks, weekTasks, monthTasks, yearTasks, currentDate, containerIds])

  // 拖拽开始处理
  const handleDragStart = ({ active }: DragStartEvent) => {
    console.log('Drag started:', active.id)
    setActiveTaskId(active.id as string)
  }

  // 拖拽悬停处理（跨列移动预览）- 借鉴 example 实现实时反馈
  const handleDragOver = ({ active, over }: DragOverEvent) => {
    if (!over) return

    const activeContainer = findTaskContainer(active.id as string, containerTasks)
    let overContainer = over.id as string
    
    // 优化容器识别：先检查是否是容器ID，再查找任务所属容器
    if (!containerTasks.hasOwnProperty(overContainer)) {
      overContainer = findTaskContainer(over.id as string, containerTasks) || overContainer
    }
    
    console.log('Drag over:', {
      active: active.id,
      over: over.id,
      activeContainer,
      overContainer
    })

    // 检查是否是跨列移动且有效
    if (activeContainer && 
        activeContainer !== overContainer && 
        isValidCrossColumnMove(activeContainer, overContainer)) {
      
      console.log('Valid cross-column move detected - 实时视觉反馈激活')
      
      // TODO: 这里可以添加实时预览逻辑
      // 例如：高亮目标容器、显示插入指示器等
      // 暂时通过console提供反馈，未来可扩展为视觉效果
      
      // 示例：可以添加临时CSS类来高亮目标容器
      // const targetElement = document.querySelector(`[data-container-id="${overContainer}"]`)
      // if (targetElement) {
      //   targetElement.classList.add('drag-over-highlight')
      // }
    }
  }

  // 拖拽结束处理
  const handleDragEnd = async ({ active, over }: DragEndEvent) => {
    const activeTaskId = active.id as string
    const activeContainer = findTaskContainer(activeTaskId, containerTasks)
    
    if (!over || !activeContainer) {
      setActiveTaskId(null)
      return
    }

    // 尝试将over.id作为容器ID，如果不是则查找任务所属容器
    let overContainer = over.id as string
    
    // 检查over.id是否是有效的容器ID
    if (!containerTasks.hasOwnProperty(overContainer)) {
      // 如果不是容器ID，则查找这个任务ID所属的容器
      overContainer = findTaskContainer(over.id as string, containerTasks) || overContainer
    }

    console.log('Drag end - Active container:', activeContainer, 'Over container:', overContainer)

    // 跨列移动
    if (activeContainer !== overContainer && 
        isValidCrossColumnMove(activeContainer, overContainer)) {
      
      const task = containerTasks[activeContainer].find(t => t.id === activeTaskId)
      if (!task) {
        setActiveTaskId(null)
        return
      }

      try {
        console.log('Moving task across columns:', {
          task: task.title,
          from: activeContainer,
          to: overContainer
        })
        
        // 更新任务的时间字段
        const timeFieldUpdates = updateTaskTimeFields(task, overContainer, currentDate)
        console.log('Time field updates:', timeFieldUpdates)
        
        // 更新任务到数据库
        await updateTask(activeTaskId, timeFieldUpdates)
      } catch (error) {
        console.error('Failed to move task across columns:', error)
      }
    } 
    // 栏内排序
    else if (activeContainer === overContainer && over.id !== active.id) {
      console.log('Reordering within same container:', activeContainer)
      
      const tasksInContainer = containerTasks[activeContainer]
      if (!tasksInContainer || tasksInContainer.length <= 1) {
        console.log('Not enough tasks to reorder')
        setActiveTaskId(null)
        return
      }

      try {
        // 使用 reorderTasks 工具函数重新排序
        // 使用类型断言来处理联合类型的问题
        const reorderedTasks = reorderTasks(
          tasksInContainer as any[],
          activeTaskId, 
          over.id as string
        ) as typeof tasksInContainer
        console.log('Reordered tasks:', reorderedTasks.map(t => ({ id: t.id, title: t.title })))
        
        // 为重新排序的任务设置新的 createdAt 时间戳来反映新顺序
        // 这是一个简单的排序策略，基于拖拽后的数组顺序更新时间戳
        const now = new Date()
        const updates = reorderedTasks.map((task, index) => {
          const newTimestamp = new Date(now.getTime() - (reorderedTasks.length - index) * 1000)
          return updateTask(task.id, { createdAt: newTimestamp })
        })

        await Promise.all(updates)
        console.log('Successfully reordered tasks within container')
      } catch (error) {
        console.error('Failed to reorder tasks within container:', error)
      }
    } else {
      console.log('No action needed - same position or invalid move')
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

  const renderDashboardView = () => {
    if (loading) {
      return (
        <div className="horizons-dashboard">
          <div className="loading">
            <div>Loading dashboard...</div>
          </div>
        </div>
      )
    }

    if (error) {
      return (
        <div className="horizons-dashboard">
          <div className="error-state">
            <div>Error loading data: {error}</div>
          </div>
        </div>
      )
    }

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