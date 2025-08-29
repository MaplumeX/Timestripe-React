import React, { useState } from 'react'
import { DndContext, closestCenter, DragEndEvent } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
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

export const MonthsView: React.FC = () => {
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth() + 1) // Position current month in second column
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear())
  const { monthTasks, updateTask } = useData()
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
  const createDragEndHandler = (monthTasks: any[]) => {
    return async (event: DragEndEvent) => {
      const { active, over } = event
      
      if (!over || active.id === over.id) {
        return
      }
      
      const reorderedTasks = reorderTasks(monthTasks, active.id as string, over.id as string)
      
      // 更新任务的创建时间以反映新的顺序
      const now = Date.now()
      for (let i = 0; i < reorderedTasks.length; i++) {
        const task = reorderedTasks[i]
        const newCreatedAt = new Date(now + i * 1000) // 每个任务间隔1秒
        await updateTask(task.id, { createdAt: newCreatedAt })
      }
    }
  }

  return (
    <div className="months-view">
      <div className="scrollable-columns">
        {allMonths.map((monthData) => {
          const { tasksForMonth } = getMonthData(monthData.monthIndex, monthData.year)
          const today = new Date()
          const isCurrentMonth = monthData.monthIndex === today.getMonth() && monthData.year === today.getFullYear()
          
          return (
            <div key={`${monthData.year}-${monthData.monthIndex}`} className={`time-column ${isCurrentMonth ? 'current-month' : ''}`}>
              <div className="column-header">
                <h3>{formatMonth(new Date(monthData.year, monthData.monthIndex), dateDisplayMode)}</h3>
                <span className="date-range">{formatYear(new Date(monthData.year, monthData.monthIndex), dateDisplayMode)}</span>
              </div>
              <div className="column-content">
                <DndContext 
                  collisionDetection={closestCenter}
                  onDragEnd={createDragEndHandler(tasksForMonth)}
                >
                  <SortableContext 
                    items={tasksForMonth.map(task => task.id)}
                    strategy={verticalListSortingStrategy}
                  >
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
                  </SortableContext>
                </DndContext>
                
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
        })}
        
        {/* Year column using same structure as YearsView */}
        <YearColumn 
          referenceDate={secondMonthDate} 
          className="year-context-in-months"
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
  )
}