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
import { WeekColumn } from './WeekColumn'
import { MonthColumn } from './MonthColumn'
import { matchesTimeContext, getWeekStart } from '../../utils/taskTimeUtils'
import { reorderTasks, sortTasksByField, SortType } from '../../utils/taskSorting'
import {
  findTaskContainer,
  isValidCrossColumnMove,
  updateTaskTimeFields
} from '../../utils/crossColumnDrag'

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
  const { weekTasks, monthTasks, updateTask, refreshData } = useData()
  const { getContainerSort, updateContainerSort } = useSettings()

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

  // 删除 containerIds 生成，直接在渲染中处理
  // 组织容器任务数据
  const containerTasks = useMemo(() => {
    const tasks: Record<string, any[]> = {}
    
    // 为每个周容器收集任务
    allWeeks.forEach((weekData) => {
      const containerId = `week-${weekData.year}-${weekData.weekNumber}`
      const { weekStart } = getWeekDates(weekData.weekNumber, weekData.year)
      
      const weekTasksFiltered = weekTasks.filter(task => 
        !task.parentId && matchesTimeContext(task, weekStart, 'week')
      )
      
      // 使用与HorizonsDashboard相同的排序逻辑
      const sortedWeekTasks = sortTasksByField(weekTasksFiltered, getContainerSort(containerId), 'asc')
      
      tasks[containerId] = sortedWeekTasks
    })
    
    // 为月容器收集任务（使用第二周作为参考）
    if (allWeeks.length > 1) {
      const referenceWeek = allWeeks[1]
      const { weekStart } = getWeekDates(referenceWeek.weekNumber, referenceWeek.year)
      const month = weekStart.getMonth() + 1
      const monthContainerId = `month-${referenceWeek.year}-${month}`
      
      const monthTasksFiltered = monthTasks.filter(task => 
        !task.parentId && matchesTimeContext(task, weekStart, 'month')
      )
      
      // 使用与HorizonsDashboard相同的排序逻辑
      const sortedMonthTasks = sortTasksByField(monthTasksFiltered, getContainerSort(monthContainerId), 'asc')
      
      tasks[monthContainerId] = sortedMonthTasks
    }
    
    console.log('WeeksView container tasks:', tasks)
    return tasks
  }, [allWeeks, weekTasks, monthTasks, getContainerSort])

  // 排序状态变更处理函数（支持自定义排序的特殊处理）
  const handleSortChange = useCallback(async (containerId: string, sortType: SortType) => {
    if (sortType === 'custom') {
      const targetTasks = containerTasks[containerId] || []
      
      if (targetTasks.length > 0) {
        console.log(`WeeksView切换到自定义排序，为容器${containerId}的${targetTasks.length}个任务设置customOrder`)
        
        try {
          const updatePromises = targetTasks.map((task, index) => 
            updateTask(task.id, {
              customOrder: (index + 1) * 100,
              updatedAt: new Date()
            })
          )
          
          await Promise.all(updatePromises)
          console.log(`WeeksView 容器${containerId}自定义排序字段设置完成`)
          await refreshData()
        } catch (error) {
          console.error('WeeksView设置自定义排序失败:', error)
          return
        }
      }
    }
    
    updateContainerSort(containerId, sortType)
  }, [updateContainerSort, containerTasks, updateTask, refreshData])

  // 拖拽动画配置 - 统一150ms流畅动画
  const dropAnimation: DropAnimation = {
    ...defaultDropAnimation,
    duration: 150,
  }

  // 拖拽处理函数（优化版本）
  const handleDragStart = useCallback(({ active }: DragStartEvent) => {
    console.log('WeeksView drag started:', active.id)
    setActiveTaskId(active.id as string)
  }, [])

  const handleDragOver = useCallback(({ active, over }: DragOverEvent) => {
    if (!over) return

    const activeContainer = findTaskContainer(active.id as string, containerTasks)
    let overContainer = over.id as string
    
    // 优化容器识别：先检查是否是容器ID，再查找任务所属容器
    if (!containerTasks.hasOwnProperty(overContainer)) {
      overContainer = findTaskContainer(over.id as string, containerTasks) || overContainer
    }
    
    console.log('WeeksView drag over:', {
      active: active.id,
      over: over.id,
      activeContainer,
      overContainer
    })

    // 检查是否是跨列移动且有效
    if (activeContainer && 
        activeContainer !== overContainer && 
        isValidCrossColumnMove(activeContainer, overContainer)) {
      
      console.log('Valid cross-column move detected in WeeksView - 实时视觉反馈激活')
      
      // TODO: 这里可以添加实时预览逻辑
      // 例如：高亮目标容器、显示插入指示器等
      // 暂时通过console提供反馈，未来可扩展为视觉效果
    }
  }, [containerTasks])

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

    console.log('WeeksView drag end - Active container:', activeContainer, 'Over container:', overContainer)

    // 跨列移动
    if (activeContainer !== overContainer && 
        isValidCrossColumnMove(activeContainer, overContainer)) {
      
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
        
        // 更新任务的时间字段 - 使用统一的函数签名
        // 根据目标容器类型确定参考日期
        let referenceDate: Date
        if (overContainer.startsWith('week-')) {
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
        } else if (overContainer.startsWith('month-')) {
          // month-2025-8 格式，提取年份和月份
          const parts = overContainer.replace('month-', '').split('-')
          const year = parseInt(parts[0])
          const month = parseInt(parts[1])
          referenceDate = new Date(year, month - 1, 1) // 月份从0开始
        } else {
          // 默认使用当前日期
          referenceDate = new Date()
        }
        
        const timeFieldUpdates = updateTaskTimeFields(task, overContainer, referenceDate)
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
        console.log('Reordered tasks in WeeksView:', reorderedTasks.map(t => ({ id: t.id, title: t.title })))
        
        // 为重新排序的任务设置 customOrder 字段和更新时间
        const now = new Date()
        const updates = reorderedTasks.map((task, index) => {
          return updateTask(task.id, { 
            customOrder: (index + 1) * 100,  // 100, 200, 300... 便于后续插入
            updatedAt: now
          })
        })

        await Promise.all(updates)
        
        // 关键：拖拽排序后，自动将该列的排序状态切换为"自定义排序"
        if (activeContainer.startsWith('week-')) {
          updateContainerSort(activeContainer, 'custom')
          console.log('WeeksView: Week container sort state changed to custom:', activeContainer)
        } else if (activeContainer.startsWith('month-')) {
          updateContainerSort(activeContainer, 'custom')
          console.log('WeeksView: Month container sort state changed to custom:', activeContainer)
        }
        
        console.log('Successfully reordered tasks within container in WeeksView, customOrder updated')
      } catch (error) {
        console.error('Failed to reorder tasks within container in WeeksView:', error)
      }
    } else {
      console.log('No action needed in WeeksView - same position or invalid move')
    }

    setActiveTaskId(null)
  }

  // 获取活动任务
  const activeTask = useMemo(() => {
    if (!activeTaskId) return null
    for (const tasks of Object.values(containerTasks)) {
      const task = tasks.find(t => t.id === activeTaskId)
      if (task) return task
    }
    return null
  }, [activeTaskId, containerTasks])

  // 导航函数
  const goToPrev = () => {
    if (currentWeek <= 1) {
      if (currentYear > 2020) {
        setCurrentYear(prev => prev - 1)
        setCurrentWeek(52)
      }
    } else {
      setCurrentWeek(prev => prev - 1)
    }
  }

  const goToToday = () => {
    setCurrentYear(new Date().getFullYear())
    const currentWeekNum = getCurrentWeekNumber()
    setCurrentWeek(currentWeekNum + 1)
  }

  const goToNext = () => {
    if (currentWeek >= 52) {
      if (currentYear < 2050) {
        setCurrentYear(prev => prev + 1)
        setCurrentWeek(1)
      }
    } else {
      setCurrentWeek(prev => prev + 1)
    }
  }

  const isPrevDisabled = currentYear <= 2020 && currentWeek <= 1
  const isNextDisabled = currentYear >= 2050 && currentWeek >= 52
  
  const isTodayDisabled = () => {
    const today = new Date()
    const currentWeekNum = getCurrentWeekNumber()
    const currentYearNum = today.getFullYear()
    return currentYear === currentYearNum && currentWeek === currentWeekNum + 1
  }

  // 判断是否是当前周 - 使用与WeekColumn相同的计算逻辑
  const isCurrentWeek = (referenceDate: Date) => {
    const today = new Date()
    const startOfWeek = getWeekStart(referenceDate)
    const endOfWeek = new Date(startOfWeek)
    endOfWeek.setDate(startOfWeek.getDate() + 6)
    endOfWeek.setHours(23, 59, 59, 999)
    
    return today >= startOfWeek && today <= endOfWeek
  }

  // Get second week's start date for month context (index 1)
  const secondWeekInfo = allWeeks.length > 1 ? allWeeks[1] : allWeeks[0]
  const { weekStart: secondWeekStart } = secondWeekInfo ? getWeekDates(secondWeekInfo.weekNumber, secondWeekInfo.year) : { weekStart: new Date() }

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
          {allWeeks.map((weekData) => {
            const { weekStart, weekEnd } = getWeekDates(weekData.weekNumber, weekData.year)
            const containerId = `week-${weekData.year}-${weekData.weekNumber}`
            const tasksForWeek = containerTasks[containerId] || []
            const isCurrent = isCurrentWeek(weekStart) // 传递weekStart给isCurrentWeek
            
            return (
              <WeekColumn
                key={`${weekData.year}-${weekData.weekNumber}`}
                referenceDate={weekStart}
                title={`W${weekData.weekNumber}, ${weekData.year}`}
                containerId={containerId}
                tasks={tasksForWeek}
                className={isCurrent ? 'current-week' : ''}
                sortType={getContainerSort(containerId)}
                onSortChange={(sortType) => handleSortChange(containerId, sortType)}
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
                const { weekStart } = getWeekDates(referenceWeek.weekNumber, referenceWeek.year)
                const month = weekStart.getMonth() + 1
                return `month-${referenceWeek.year}-${month}`
              })()}
              tasks={containerTasks[`month-${secondWeekInfo?.year}-${secondWeekStart.getMonth() + 1}`]}
              sortType={getContainerSort(`month-${secondWeekInfo?.year}-${secondWeekStart.getMonth() + 1}`)}
              onSortChange={(sortType) => handleSortChange(`month-${secondWeekInfo?.year}-${secondWeekStart.getMonth() + 1}`, sortType)}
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