import React, { useState } from 'react'
import { DndContext, closestCenter, DragEndEvent } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { useData } from '../../contexts/DataContext'
import { useSettings } from '../../contexts/SettingsContext'
import { TaskInput } from '../common/TaskInput'
import { TaskItem } from '../task/TaskItem'
import { SortableTaskItem } from '../common/SortableTaskItem'
import { ViewNavigation } from '../common/ViewNavigation'
import { formatYear } from '../../utils/dateUtils'
import { matchesTimeContext } from '../../utils/taskTimeUtils'
import { reorderTasks } from '../../utils/taskSorting'

export const YearsView: React.FC = () => {
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear() + 1) // Position current year in second column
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
  const createDragEndHandler = (yearTasks: any[]) => {
    return async (event: DragEndEvent) => {
      const { active, over } = event
      
      if (!over || active.id === over.id) {
        return
      }
      
      const reorderedTasks = reorderTasks(yearTasks, active.id as string, over.id as string)
      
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
    <div className="years-view">
      <div className="scrollable-columns">
        {allYears.map(year => {
          const { tasksForYear } = getYearData(year)
          const today = new Date()
          const isCurrentYear = year === today.getFullYear()
          
          return (
            <div key={year} className={`time-column ${isCurrentYear ? 'current-year' : ''}`}>
              <div className="column-header">
                <h3>{formatYear(new Date(year, 0, 1), dateDisplayMode)}</h3>
                <span className="date-range">&nbsp;</span>
              </div>
              <div className="column-content">
                <DndContext 
                  collisionDetection={closestCenter}
                  onDragEnd={createDragEndHandler(tasksForYear)}
                >
                  <SortableContext 
                    items={tasksForYear.map(task => task.id)}
                    strategy={verticalListSortingStrategy}
                  >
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
                  </SortableContext>
                </DndContext>
                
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
  )
}