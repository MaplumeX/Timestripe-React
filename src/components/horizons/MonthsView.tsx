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
import { MonthColumn } from './MonthColumn'
import { YearColumn } from './YearColumn'
import { matchesTimeContext } from '../../utils/taskTimeUtils'
import { reorderTasks, sortTasksByField, SortType } from '../../utils/taskSorting'
import {
  findTaskContainer,
  isValidCrossColumnMove,
  updateTaskTimeFields
} from '../../utils/crossColumnDrag'

export const MonthsView: React.FC = () => {
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth() + 1) // Position current month in second column
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear())
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null)
  const { monthTasks, yearTasks, updateTask, refreshData } = useData()
  const { getContainerSort, updateContainerSort } = useSettings()
  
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

  // 组织容器任务数据
  const containerTasks = useMemo(() => {
    const tasks: Record<string, any[]> = {}
    
    // 为每个月容器收集任务
    allMonths.forEach((monthData) => {
      const month = monthData.monthIndex + 1 // 转换为1-12
      const containerId = `month-${monthData.year}-${month}`
      
      const monthTasksFiltered = monthTasks.filter(task => 
        !task.parentId && matchesTimeContext(task, new Date(monthData.year, monthData.monthIndex, 1), 'month')
      )
      const sortedMonthTasks = sortTasksByField(monthTasksFiltered, getContainerSort(containerId), 'asc')
      
      tasks[containerId] = sortedMonthTasks
    })
    
    // 为年容器收集任务（使用第二月作为参考）
    if (allMonths.length > 1) {
      const referenceMonth = allMonths[1]
      const yearContainerId = `year-${referenceMonth.year}`
      
      const yearTasksFiltered = yearTasks.filter(task => 
        !task.parentId && matchesTimeContext(task, new Date(referenceMonth.year, 0, 1), 'year')
      )
      const sortedYearTasks = sortTasksByField(yearTasksFiltered, getContainerSort(yearContainerId), 'asc')
      
      tasks[yearContainerId] = sortedYearTasks
    }
    
    return tasks
  }, [allMonths, monthTasks, yearTasks, getContainerSort])

  // 排序状态变更处理函数（支持自定义排序的特殊处理）
  const handleSortChange = useCallback(async (containerId: string, sortType: SortType) => {
    if (sortType === 'custom') {
      const targetTasks = containerTasks[containerId] || []
      
      if (targetTasks.length > 0) {
        console.log(`MonthsView切换到自定义排序，为容器${containerId}的${targetTasks.length}个任务设置customOrder`)
        
        try {
          const updatePromises = targetTasks.map((task, index) => 
            updateTask(task.id, {
              customOrder: (index + 1) * 100,
              updatedAt: new Date()
            })
          )
          
          await Promise.all(updatePromises)
          console.log(`MonthsView 容器${containerId}自定义排序字段设置完成`)
          await refreshData()
        } catch (error) {
          console.error('MonthsView设置自定义排序失败:', error)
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
    console.log('MonthsView drag started:', active.id)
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
    
    console.log('MonthsView drag over:', {
      active: active.id,
      over: over.id,
      activeContainer,
      overContainer
    })

    // 检查是否是跨列移动且有效
    if (activeContainer && 
        activeContainer !== overContainer && 
        isValidCrossColumnMove(activeContainer, overContainer)) {
      
      console.log('Valid cross-column move detected in MonthsView - 实时视觉反馈激活')
      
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

    console.log('MonthsView drag end - Active container:', activeContainer, 'Over container:', overContainer)

    // 跨列移动
    if (activeContainer !== overContainer && 
        isValidCrossColumnMove(activeContainer, overContainer)) {
      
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
        
        // 更新任务的时间字段 - 使用统一的函数签名
        // 根据目标容器类型确定参考日期
        let referenceDate: Date
        if (overContainer.startsWith('month-')) {
          // month-2025-8 格式，提取年份和月份
          const parts = overContainer.replace('month-', '').split('-')
          const year = parseInt(parts[0])
          const month = parseInt(parts[1])
          referenceDate = new Date(year, month - 1, 1) // 月份从0开始
        } else if (overContainer.startsWith('year-')) {
          // year-2025 格式，提取年份
          const year = parseInt(overContainer.replace('year-', ''))
          referenceDate = new Date(year, 0, 1) // 年份的开始日期
        } else {
          // 默认使用当前日期
          referenceDate = new Date()
        }
        
        const timeFieldUpdates = updateTaskTimeFields(task, overContainer, referenceDate)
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
        console.log('Reordered tasks in MonthsView:', reorderedTasks.map(t => ({ id: t.id, title: t.title })))
        
        // 为重新排序的任务设置 customOrder 字段和更新时间
        const now = new Date()
        const updates = reorderedTasks.map((task, index) => {
          return updateTask(task.id, { 
            customOrder: (index + 1) * 100,  // 100, 200, 300... 便于后续插入
            updatedAt: now
          })
        })

        await Promise.all(updates)
        console.log('Successfully reordered tasks within container in MonthsView, customOrder updated')
        
        // 更新排序状态为自定义排序
        if (activeContainer.startsWith('month-')) {
          updateContainerSort(activeContainer, 'custom')
          console.log('MonthsView: Month container sort state changed to custom:', activeContainer)
        } else if (activeContainer.startsWith('year-')) {
          updateContainerSort(activeContainer, 'custom')
          console.log('MonthsView: Year container sort state changed to custom:', activeContainer)
        }
      } catch (error) {
        console.error('Failed to reorder tasks within container in MonthsView:', error)
      }
    } else {
      console.log('No action needed in MonthsView - same position or invalid move')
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
          {allMonths.map((monthData) => {
            const month = monthData.monthIndex + 1 // 转换为1-12
            const containerId = `month-${monthData.year}-${month}`
            const tasksForMonth = containerTasks[containerId] || []
            const today = new Date()
            const isCurrentMonth = monthData.monthIndex === today.getMonth() && monthData.year === today.getFullYear()
            
            return (
              <MonthColumn
                key={`${monthData.year}-${monthData.monthIndex}`}
                referenceDate={new Date(monthData.year, monthData.monthIndex, 1)}
                containerId={containerId}
                tasks={tasksForMonth}
                className={isCurrentMonth ? 'current-month' : ''}
                sortType={getContainerSort(containerId)}
                onSortChange={(sortType) => handleSortChange(containerId, sortType)}
              />
            )
          })}
          
          {/* Year column using same structure as YearsView */}
          <YearColumn 
            referenceDate={secondMonthDate} 
            className="year-context-in-months"
            containerId={`year-${secondMonthData?.year}`}
            tasks={containerTasks[`year-${secondMonthData?.year}`]}
            sortType={getContainerSort(`year-${secondMonthData?.year}`)}
            onSortChange={(sortType) => handleSortChange(`year-${secondMonthData?.year}`, sortType)}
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