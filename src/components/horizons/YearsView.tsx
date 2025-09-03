import React, { useState, useMemo, useCallback } from 'react'
import {
  DndContext,
  closestCorners,
  useSensors,
  useSensor,
  PointerSensor,
  KeyboardSensor
} from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import { useData } from '../../contexts/DataContext'
import { useSettings } from '../../contexts/SettingsContext'
import { ViewNavigation } from '../common/ViewNavigation'
import { YearColumn } from './YearColumn'
import { TaskDragOverlay } from '../common/TaskDragOverlay'
import { useViewDragHandling } from '../../hooks/useViewDragHandling'
import { useContainerTasks } from '../../hooks/useContainerTasks'
import { useHorizonsSortHandling } from '../../hooks/useHorizonsSortHandling'
import { 
  addYearsWithBoundary, 
  isDateAtMinBoundary, 
  isDateAtMaxBoundary,
  isTodayDisabled
} from '../../utils/timeNavigationUtils'

export const YearsView: React.FC = () => {
  const { yearTasks, updateTask, refreshData } = useData()
  const { viewSortStates, updateViewSort } = useSettings()
  const [currentDate, setCurrentDate] = useState(new Date())

  // 简化的时间导航逻辑
  const navigation = useMemo(() => {
    const isPrevDisabled = isDateAtMinBoundary(currentDate)
    const isNextDisabled = isDateAtMaxBoundary(currentDate)
    const todayDisabled = isTodayDisabled(currentDate, 'year')

    return {
      currentDate,
      goToPrev: () => setCurrentDate(prev => addYearsWithBoundary(prev.getFullYear(), -1)),
      goToToday: () => setCurrentDate(new Date()),
      goToNext: () => setCurrentDate(prev => addYearsWithBoundary(prev.getFullYear(), 1)),
      isPrevDisabled,
      isNextDisabled,
      isTodayDisabled: todayDisabled
    }
  }, [currentDate])

  // 生成容器IDs
  const containerIds = useMemo(() => {
    const ids: Record<string, string> = {}
    
    // 生成5年的容器ID，当前年在第二列（offset=1）
    for (let i = 0; i < 5; i++) {
      const offset = i - 1  // -1, 0, 1, 2, 3年
      const year = currentDate.getFullYear() + offset
      ids[`year-${i}`] = `year-${year}`
    }
    
    console.log('YearsView Generated container IDs:', ids)
    return ids
  }, [currentDate])

  // 生成时间片数据
  const timeSlices = useMemo(() => {
    const slices = []
    const today = new Date()
    
    for (let i = 0; i < 5; i++) {
      const offset = i - 1  // -1, 0, 1, 2, 3年
      const year = currentDate.getFullYear() + offset
      const date = new Date(year, 0, 1)
      
      const isCurrentYear = year === today.getFullYear()
      
      slices.push({
        id: `year-${i}`,
        containerId: containerIds[`year-${i}`],
        date: new Date(date),
        label: year.toString(),
        isCurrentYear
      })
    }
    
    return slices
  }, [currentDate, containerIds])

  // 使用Hook管理容器任务（YearsView没有上下文列）
  const containerTasks = useContainerTasks({
    taskSources: {
      baseTasks: yearTasks
    },
    timeSlices,
    contextColumn: undefined,
    sortStates: viewSortStates.yearsView,
    viewType: 'years',
    timeContext: 'year'
  })

  // 获取列对应的容器ID
  const getContainerIdForColumn = useCallback((columnType: string) => {
    const index = parseInt(columnType.replace('year', ''))
    if (!isNaN(index) && timeSlices[index]) {
      return timeSlices[index].containerId
    }
    return ''
  }, [timeSlices])

  // 使用拖拽处理Hook
  const {
    previewContainerTasks,
    activeTask,
    dropAnimation,
    handleDragStart,
    handleDragOver,
    handleDragEnd
  } = useViewDragHandling({
    containerTasks,
    updateTask,
    refreshData,
    timeSlices,
    currentDate,
    viewType: 'years',
    updateViewSort
  })

  // 使用HorizonsDashboard风格的排序处理Hook（修复：支持完整的三参数调用）
  const { handleSortChange } = useHorizonsSortHandling({
    previewContainerTasks,
    updateTask,
    refreshData,
    updateSort: (columnType, sortType, direction) => updateViewSort('yearsView', columnType, sortType, direction),
    getContainerIdForColumn,
    viewName: 'YearsView'
  })

  // 拖拽传感器配置
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className="years-view">
        <div className="scrollable-columns">
          {timeSlices.map((timeSlice, index) => {
            const columnName = `year${index}` as keyof typeof viewSortStates.yearsView
            const sortConfig = viewSortStates.yearsView[columnName]
            
            return (
              <YearColumn
                key={timeSlice.id}
                referenceDate={timeSlice.date}
                title={timeSlice.label}
                containerId={timeSlice.containerId}
                tasks={previewContainerTasks[timeSlice.containerId]}
                sortType={viewSortStates.yearsView[`year${index}` as keyof typeof viewSortStates.yearsView].type}
                sortDirection={viewSortStates.yearsView[`year${index}` as keyof typeof viewSortStates.yearsView].direction}
                onSortChange={(sortType, direction) => handleSortChange(`year${index}`, sortType, direction)}
                className={timeSlice.isCurrentYear ? 'current-year' : ''}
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
        activeTask={activeTask}
        dropAnimation={dropAnimation}
      />
    </DndContext>
  )
}