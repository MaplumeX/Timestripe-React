import React from 'react'
import { DndContext, closestCorners } from '@dnd-kit/core'
import { ViewNavigation } from '../common/ViewNavigation'
import { DayColumn } from './DayColumn'
import { WeekColumn } from './WeekColumn'
import { TaskDragOverlay } from '../common/TaskDragOverlay'
import { useTimeNavigation } from '../../hooks/useTimeNavigation'
import { useContainerTasks } from '../../hooks/useContainerTasks'
import { useDragAndDrop } from '../../hooks/useDragAndDrop'


export const DaysView: React.FC = () => {
  // 使用时间导航Hook（今天显示在第二列）
  const navigation = useTimeNavigation({
    timeUnit: 'day',
    positionOffset: 1 // 将今天定位在第二列
  })

  // 使用容器任务Hook（包含Week上下文列）
  const containerData = useContainerTasks({
    timeUnit: 'day',
    currentDate: navigation.currentDate,
    timeSlices: 5, // 显示5天
    includeContextColumn: true, // 包含Week列
    viewType: 'DaysView'
  })

  // 使用拖拽Hook
  const dragAndDrop = useDragAndDrop({
    containerTasks: containerData.containerTasks,
    currentDate: navigation.currentDate,
    viewType: 'DaysView'
  })

  const today = new Date()

  return (
    <DndContext
      sensors={dragAndDrop.sensors}
      collisionDetection={closestCorners}
      onDragStart={dragAndDrop.handleDragStart}
      onDragOver={dragAndDrop.handleDragOver}
      onDragEnd={dragAndDrop.handleDragEnd}
    >
      <div className="days-view">
        <div className="scrollable-columns">
          {containerData.timeSlices.map((timeSlice, index) => {
            const isToday = timeSlice.date.toDateString() === today.toDateString()
            
            return (
              <DayColumn
                key={timeSlice.id}
                referenceDate={timeSlice.date}
                containerId={timeSlice.containerId}
                tasks={timeSlice.tasks}
                sortType={timeSlice.sortType}
                onSortChange={(sortType) => containerData.handleSortChange(timeSlice.containerId, sortType)}
                className={isToday ? 'today-column' : ''}
              />
            )
          })}
          
          {/* Week column as context */}
          {containerData.contextColumn && (
            <WeekColumn 
              referenceDate={containerData.contextColumn.date} 
              title={containerData.contextColumn.label}
              className="week-context-in-days"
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