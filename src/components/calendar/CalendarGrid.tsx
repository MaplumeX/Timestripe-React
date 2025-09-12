import React, { useMemo } from 'react'
import { useData } from '../../contexts/DataContext'
import { Task } from '../../types'
import { CalendarHeader } from './CalendarHeader'
import { TimeContainer } from './TimeContainer'
import { useCalendarData } from '../../hooks/useCalendarData'
import { useCalendarTasks } from '../../hooks/useCalendarTasks'
import { SortType, SortDirection, sortTasksByField } from '../../utils/taskSorting'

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

/**
 * 日历网格主组件 - 统一时间容器架构
 * 
 * 重构变更：
 * - 移除CalendarBody和CalendarWeek中间层
 * - 直接使用TimeContainer数组渲染
 * - 保持网格布局和数据处理逻辑不变
 * - 集成完整的任务管理功能
 * 
 * 架构简化：
 * 旧: CalendarGrid → CalendarHeader + CalendarBody → CalendarWeek → DayCell + WeekIndicator
 * 新: CalendarGrid → CalendarHeader + TimeContainer[]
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
  const { dayTasks, weekTasks, updateTask, refreshData } = useData()
  const today = useMemo(() => new Date(), [])

  // 使用任务处理hook
  const { containerTasks: processedContainerTasks } = useCalendarTasks({
    year,
    month,
    dayTasks,
    weekTasks,
    externalContainerTasks: containerTasks
  })

  // 优先使用外部传递的容器任务（拖拽预览数据），否则使用内部处理的任务数据
  const activeContainerTasks = containerTasks || processedContainerTasks

  // 使用日历数据hook
  const { weeks, monthNames, weekdayHeaders } = useCalendarData({
    year,
    month,
    selectedDate,
    today,
    containerTasks: activeContainerTasks,
    dayTasks,
    weekTasks
  })

  // 排序处理函数 - 支持自定义排序
  const handleSortChange = (containerId: string, sortType: SortType, direction: SortDirection) => {
    // 对于自定义排序，需要先设置 customOrder 字段
    if (sortType === 'custom') {
      const tasks = activeContainerTasks[containerId] || []
      const updatePromises = tasks.map((task, index) => 
        updateTask(task.id, {
          customOrder: (index + 1) * 100,  // 100, 200, 300...
          updatedAt: new Date()
        })
      )
      
      Promise.all(updatePromises).then(() => {
        refreshData()
        onSortChange?.(containerId, sortType, direction)
      }).catch((error) => {
        console.error('设置自定义排序失败:', error)
      })
    } else {
      onSortChange?.(containerId, sortType, direction)
    }
  }

  // 应用排序状态到容器任务 - 使用持久化的容器排序状态
  const sortedContainerTasks = useMemo(() => {
    const sorted: Record<string, Task[]> = {}
    
    // 遍历所有容器，应用各自的排序状态
    Object.keys(activeContainerTasks).forEach(containerId => {
      const tasks = activeContainerTasks[containerId] || []
      const sortState = sortStates[containerId]
      
      if (sortState) {
        // 有排序状态，应用排序
        sorted[containerId] = sortTasksByField(tasks, sortState.type, sortState.direction)
      } else {
        // 无排序状态，使用默认排序
        sorted[containerId] = sortTasksByField(tasks, 'createdAt', 'asc')
      }
    })
    
    return sorted
  }, [activeContainerTasks, sortStates])

  return (
    <div className="calendar-grid">
      <CalendarHeader
        year={year}
        month={month}
        monthNames={monthNames}
        weekdayHeaders={weekdayHeaders}
      />
      
      <div className="calendar-body">
        {weeks.map((weekData, weekIndex) => (
          <div key={`week-${weekIndex}`} className="calendar-week">
            {/* 7个日容器 */}
            {weekData.days.map((dayData) => (
              <TimeContainer
                key={dayData.containerId}
                timeType="day"
                date={dayData.date}
                containerId={dayData.containerId}
                tasks={sortedContainerTasks[dayData.containerId] || []}
                isCurrentMonth={dayData.isCurrentMonth}
                isToday={dayData.isToday}
                isSelected={dayData.isSelected}
                onClick={() => onDateChange(dayData.date)}
                showSortMenu={showSortMenus}
                sortType={sortStates[dayData.containerId]?.type || 'createdAt'}
                sortDirection={sortStates[dayData.containerId]?.direction || 'asc'}
                onSortChange={(sortType, direction) => 
                  handleSortChange(dayData.containerId, sortType, direction)
                }
              />
            ))}
            
            {/* 1个周容器 */}
            <TimeContainer
              key={weekData.weekContainerId}
              timeType="week"
              date={weekData.weekStartDate}
              containerId={weekData.weekContainerId}
              tasks={sortedContainerTasks[weekData.weekContainerId] || []}
              weekNumber={weekData.weekNumber}
              showSortMenu={showSortMenus}
              sortType={sortStates[weekData.weekContainerId]?.type || 'createdAt'}
              sortDirection={sortStates[weekData.weekContainerId]?.direction || 'asc'}
              onSortChange={(sortType, direction) => 
                handleSortChange(weekData.weekContainerId, sortType, direction)
              }
            />
          </div>
        ))}
      </div>
    </div>
  )
}