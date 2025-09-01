import React from 'react'
import { DndContext, closestCorners } from '@dnd-kit/core'
import { ViewNavigation } from '../common/ViewNavigation'
import { YearColumn } from './YearColumn'
import { TaskDragOverlay } from '../common/TaskDragOverlay'
import { useTimeNavigation } from '../../hooks/useTimeNavigation'
import { useContainerTasks } from '../../hooks/useContainerTasks'
import { useDragAndDrop } from '../../hooks/useDragAndDrop'

export const YearsView: React.FC = () => {
  // 使用时间导航Hook（当前年显示在第二列）
  const navigation = useTimeNavigation({
    timeUnit: 'year',
    positionOffset: 1 // 将当前年定位在第二列
  })

  // 使用容器任务Hook（不包含上下文列）
  const containerData = useContainerTasks({
    timeUnit: 'year',
    currentDate: navigation.currentDate,
    timeSlices: 5, // 显示5年
    includeContextColumn: false, // 年视图没有更大的时间单位上下文
    viewType: 'YearsView'
  })

  // 使用拖拽Hook
  const dragAndDrop = useDragAndDrop({
    containerTasks: containerData.containerTasks,
    currentDate: navigation.currentDate,
    viewType: 'YearsView'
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
      <div className="years-view">
        <div className="scrollable-columns">
          {containerData.timeSlices.map((timeSlice) => {
            const isCurrentYear = timeSlice.date.getFullYear() === today.getFullYear()
            
            return (
              <YearColumn
                key={timeSlice.id}
                referenceDate={timeSlice.date}
                containerId={timeSlice.containerId}
                tasks={timeSlice.tasks}
                className={isCurrentYear ? 'current-year' : ''}
                sortType={timeSlice.sortType}
                onSortChange={(sortType) => containerData.handleSortChange(timeSlice.containerId, sortType)}
              />
            )
          })}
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