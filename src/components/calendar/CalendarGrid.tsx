import React from 'react'
import { Task } from '../../types'
import { CalendarHeader } from './CalendarHeader'
import { TimeContainer } from './TimeContainer'
import { CalendarDataProvider, useCalendarDataContext } from './CalendarDataProvider'
import { SortType, SortDirection } from '../../utils/taskSorting'

interface CalendarGridProps {
  year: number
  month: number
  selectedDate: Date
  onDateChange: (date: Date) => void
  containerTasks?: Record<string, Task[]>
  showSortMenus?: boolean
  // 排序状态管理（简化版，实际可通过Settings context管理）
  sortStates?: Record<string, { type: SortType; direction: SortDirection }>
  onSortChange?: (containerId: string, sortType: SortType, direction: SortDirection) => void
}

// 内部实现组件，使用CalendarDataProvider
interface CalendarGridInternalProps {
  selectedDate: Date
  onDateChange: (date: Date) => void
  showSortMenus?: boolean
}

/**
 * 内部CalendarGrid组件实现
 * 使用CalendarDataProvider提供的统一数据源
 * 
 * 重构后架构：
 * CalendarGrid → CalendarDataProvider → CalendarGridInternal → CalendarHeader + TimeContainer[]
 */
const CalendarGridInternal: React.FC<CalendarGridInternalProps> = ({
  selectedDate,
  onDateChange,
  showSortMenus = true
}) => {
  // 从CalendarDataProvider获取统一数据源
  const {
    containerTasks,
    sortStates,
    updateSort,
    weeks,
    monthNames,
    weekdayHeaders
  } = useCalendarDataContext()

  return (
    <div className="calendar-grid">
      <CalendarHeader
        year={selectedDate.getFullYear()}
        month={selectedDate.getMonth()}
        monthNames={monthNames}
        weekdayHeaders={weekdayHeaders}
      />
      
      <div className="calendar-body">
        {weeks.map((weekData, weekIndex) => (
          <div key={`week-${weekIndex}`} className="calendar-week">
            {/* 7个日容器 */}
            {weekData.days.map((dayData: any) => (
              <TimeContainer
                key={dayData.containerId}
                timeType="day"
                date={dayData.date}
                containerId={dayData.containerId}
                tasks={containerTasks[dayData.containerId] || []}
                isCurrentMonth={dayData.isCurrentMonth}
                isToday={dayData.isToday}
                isSelected={dayData.isSelected}
                onClick={() => onDateChange(dayData.date)}
                showSortMenu={showSortMenus}
                sortType={sortStates[dayData.containerId]?.type || 'createdAt'}
                sortDirection={sortStates[dayData.containerId]?.direction || 'asc'}
                onSortChange={(sortType, direction) => 
                  updateSort(dayData.containerId, sortType, direction)
                }
              />
            ))}
            
            {/* 1个周容器 */}
            <TimeContainer
              key={weekData.weekContainerId}
              timeType="week"
              date={weekData.weekStartDate}
              containerId={weekData.weekContainerId}
              tasks={containerTasks[weekData.weekContainerId] || []}
              weekNumber={weekData.weekNumber}
              showSortMenu={showSortMenus}
              sortType={sortStates[weekData.weekContainerId]?.type || 'createdAt'}
              sortDirection={sortStates[weekData.weekContainerId]?.direction || 'asc'}
              onSortChange={(sortType, direction) => 
                updateSort(weekData.weekContainerId, sortType, direction)
              }
            />
          </div>
        ))}
      </div>
    </div>
  )
}

/**
 * 对外的CalendarGrid组件 - 100%向后兼容
 * 
 * 重构后架构：
 * - 数据流从4层简化为2层 (原始数据 → CalendarDataProvider → 组件直接使用)
 * - 排序逻辑统一到CalendarDataProvider管理
 * - 保持所有现有Props接口不变，确保向后兼容性
 * - 内部使用CalendarDataProvider包装，外部接口保持一致
 * 
 * 架构变更：
 * 旧: CalendarGrid → useCalendarTasks + useCalendarData + sortTasksByField → CalendarHeader + TimeContainer[]
 * 新: CalendarGrid → CalendarDataProvider → CalendarGridInternal → CalendarHeader + TimeContainer[]
 */
export const CalendarGrid: React.FC<CalendarGridProps> = ({
  year,
  month,
  selectedDate,
  onDateChange,
  containerTasks,
  showSortMenus = true,
  sortStates = {},
  onSortChange
}) => {
  // 将排序状态转换为CalendarDataProvider格式
  const convertedSortStates = Object.keys(sortStates).reduce((acc, key) => {
    acc[key] = {
      type: sortStates[key].type,
      direction: sortStates[key].direction
    }
    return acc
  }, {} as Record<string, { type: SortType; direction: SortDirection }>)

  return (
    <CalendarDataProvider
      year={year}
      month={month}
      selectedDate={selectedDate}
      externalSortStates={convertedSortStates}
      onSortChange={onSortChange}
      externalContainerTasks={containerTasks}
    >
      <CalendarGridInternal
        selectedDate={selectedDate}
        onDateChange={onDateChange}
        showSortMenus={showSortMenus}
      />
    </CalendarDataProvider>
  )
}