import React, { useMemo } from 'react'
import { useData } from '../../contexts/DataContext'
import { Task } from '../../types'
import { CalendarHeader } from './CalendarHeader'
import { CalendarBody } from './CalendarBody'
import { useCalendarData } from '../../hooks/useCalendarData'
import { useCalendarTasks } from '../../hooks/useCalendarTasks'

interface CalendarGridProps {
  year: number
  month: number
  selectedDate: Date
  onDateChange: (date: Date) => void
  containerTasks?: Record<string, Task[]>
  showSortMenus?: boolean  // 新增：控制排序菜单显示
}

/**
 * 日历网格主组件 - 重构后的分层架构
 * 
 * 职责：
 * - 组件组合和数据流管理
 * - 使用自定义hooks处理数据逻辑
 * - 统一管理子组件的props传递
 * - 保持简洁的组件结构
 */
export const CalendarGrid: React.FC<CalendarGridProps> = ({
  year,
  month,
  selectedDate,
  onDateChange,
  containerTasks,
  showSortMenus = true  // 默认启用排序菜单
}) => {
  const { dayTasks, weekTasks } = useData()
  const today = useMemo(() => new Date(), [])

  // 使用任务处理hook
  const { containerTasks: processedContainerTasks } = useCalendarTasks({
    year,
    month,
    dayTasks,
    weekTasks,
    externalContainerTasks: containerTasks
  })

  // 使用日历数据hook
  const { weeks, monthNames, weekdayHeaders } = useCalendarData({
    year,
    month,
    selectedDate,
    today,
    containerTasks: processedContainerTasks,
    dayTasks,
    weekTasks
  })

  return (
    <div className="calendar-grid">
      <CalendarHeader
        year={year}
        month={month}
        monthNames={monthNames}
        weekdayHeaders={weekdayHeaders}
      />
      
      <CalendarBody
        weeks={weeks}
        selectedDate={selectedDate}
        onDateChange={onDateChange}
        showSortMenus={showSortMenus}
      />
    </div>
  )
}