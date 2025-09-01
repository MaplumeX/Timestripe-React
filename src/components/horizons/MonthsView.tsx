import React from 'react'
import { DndContext, closestCorners } from '@dnd-kit/core'
import { ViewNavigation } from '../common/ViewNavigation'
import { MonthColumn } from './MonthColumn'
import { YearColumn } from './YearColumn'
import { TaskDragOverlay } from '../common/TaskDragOverlay'
import { useTimeNavigation } from '../../hooks/useTimeNavigation'
import { useContainerTasks } from '../../hooks/useContainerTasks'
import { useDragAndDrop } from '../../hooks/useDragAndDrop'

export const MonthsView: React.FC = () => {
  // 使用时间导航Hook（当前月显示在第二列）
  const navigation = useTimeNavigation({
    timeUnit: 'month',
    positionOffset: 1 // 将当前月定位在第二列
  })

  // 使用容器任务Hook（包含Year上下文列）
  const containerData = useContainerTasks({
    timeUnit: 'month',
    currentDate: navigation.currentDate,
    timeSlices: 5, // 显示5个月
    includeContextColumn: true, // 包含Year列
    viewType: 'MonthsView'
  })

  // 使用拖拽Hook
  const dragAndDrop = useDragAndDrop({
    containerTasks: containerData.containerTasks,
    currentDate: navigation.currentDate,
    viewType: 'MonthsView'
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
      <div className="months-view">
        <div className="scrollable-columns">
          {containerData.timeSlices.map((timeSlice) => {
            const isCurrentMonth = timeSlice.date.getMonth() === today.getMonth() && 
                                  timeSlice.date.getFullYear() === today.getFullYear()
            
            return (
              <MonthColumn
                key={timeSlice.id}
                referenceDate={timeSlice.date}
                containerId={timeSlice.containerId}
                tasks={timeSlice.tasks}
                className={isCurrentMonth ? 'current-month' : ''}
                sortType={timeSlice.sortType}
                onSortChange={(sortType) => containerData.handleSortChange(timeSlice.containerId, sortType)}
              />
            )
          })}
          
          {/* Year column as context */}
          {containerData.contextColumn && (
            <YearColumn 
              referenceDate={containerData.contextColumn.date} 
              className="year-context-in-months"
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