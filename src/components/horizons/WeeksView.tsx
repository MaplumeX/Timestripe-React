import React from 'react'
import { DndContext, closestCorners } from '@dnd-kit/core'
import { ViewNavigation } from '../common/ViewNavigation'
import { WeekColumn } from './WeekColumn'
import { MonthColumn } from './MonthColumn'
import { TaskDragOverlay } from '../common/TaskDragOverlay'
import { useTimeNavigation } from '../../hooks/useTimeNavigation'
import { useContainerTasks } from '../../hooks/useContainerTasks'
import { useDragAndDrop } from '../../hooks/useDragAndDrop'
import { matchesTimeContext, getWeekStart } from '../../utils/taskTimeUtils'

export const WeeksView: React.FC = () => {
  // 使用时间导航Hook（当前周显示在第二列）
  const navigation = useTimeNavigation({
    timeUnit: 'week',
    positionOffset: 1 // 将当前周定位在第二列
  })

  // 使用容器任务Hook（包含Month上下文列）
  const containerData = useContainerTasks({
    timeUnit: 'week',
    currentDate: navigation.currentDate,
    timeSlices: 5, // 显示5周
    includeContextColumn: true, // 包含Month列
    viewType: 'WeeksView'
  })

  // 使用拖拽Hook
  const dragAndDrop = useDragAndDrop({
    containerTasks: containerData.containerTasks,
    currentDate: navigation.currentDate,
    viewType: 'WeeksView'
  })

  // 判断是否是当前周 - 使用与WeekColumn相同的计算逻辑
  const isCurrentWeek = (referenceDate: Date) => {
    const today = new Date()
    const startOfWeek = getWeekStart(referenceDate)
    const endOfWeek = new Date(startOfWeek)
    endOfWeek.setDate(startOfWeek.getDate() + 6)
    endOfWeek.setHours(23, 59, 59, 999)
    
    return today >= startOfWeek && today <= endOfWeek
  }

  return (
    <DndContext
      sensors={dragAndDrop.sensors}
      collisionDetection={closestCorners}
      onDragStart={dragAndDrop.handleDragStart}
      onDragOver={dragAndDrop.handleDragOver}
      onDragEnd={dragAndDrop.handleDragEnd}
    >
      <div className="weeks-view">
        <div className="scrollable-columns">
          {containerData.timeSlices.map((timeSlice) => {
            const isCurrent = isCurrentWeek(timeSlice.date)
            
            return (
              <WeekColumn
                key={timeSlice.id}
                referenceDate={timeSlice.date}
                title={timeSlice.label}
                containerId={timeSlice.containerId}
                tasks={timeSlice.tasks}
                className={isCurrent ? 'current-week' : ''}
                sortType={timeSlice.sortType}
                onSortChange={(sortType) => containerData.handleSortChange(timeSlice.containerId, sortType)}
              />
            )
          })}
          
          {/* Month column as context */}
          {containerData.contextColumn && (
            <MonthColumn 
              referenceDate={containerData.contextColumn.date} 
              className="month-context-in-weeks"
              containerId={containerData.contextColumn.containerId}
              tasks={containerData.contextColumn.tasks}
              sortType={containerData.contextColumn.sortType}
              onSortChange={(sortType) => containerData.handleSortChange(containerData.contextColumn.containerId, sortType)}
            />
          )}
        </div>

        <ViewNavigation
          onPrev={navigation.goToPrev}
          onToday={navigation.goToToday}
          onNext={navigation.goToNext}
          todayLabel="Today"
          prevDisabled={navigation.isPrevDisabled}
          nextDisabled={navigation.isNextDisabled}
          todayDisabled={navigation.isTodayDisabled}
        />
      </div>
      
      <TaskDragOverlay 
        activeTask={dragAndDrop.activeTask}
        dropAnimation={dragAndDrop.dropAnimation}
      />
    </DndContext>
  )
}