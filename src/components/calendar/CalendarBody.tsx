import React from 'react'
import { CalendarWeek } from './CalendarWeek'
import { WeekData } from '../../hooks/useCalendarData'

interface CalendarBodyProps {
  weeks: WeekData[]
  selectedDate: Date
  onDateChange: (date: Date) => void
  showSortMenus?: boolean  // 新增：控制是否显示排序菜单
}

/**
 * 日历主体组件
 * 
 * @deprecated 该组件已在统一时间容器重构中废弃
 * 原因：多层嵌套增加维护复杂性，缺失排序拖拽功能
 * 替代方案：CalendarGrid 直接使用 TimeContainer 数组渲染
 * 
 * 重构变更：
 * 旧: CalendarGrid → CalendarBody → CalendarWeek → TimeContainer
 * 新: CalendarGrid → TimeContainer[]
 * 
 * 废弃时间: 2025-09-12
 * 移除计划: 下个主版本更新时移除
 * 
 * 职责：
 * - 渲染日历主体容器
 * - 管理周行组件的布局
 * - 传递事件处理函数到子组件
 */
export const CalendarBody: React.FC<CalendarBodyProps> = ({
  weeks,
  selectedDate,
  onDateChange,
  showSortMenus = true  // 默认启用排序菜单
}) => {
  return (
    <div className="calendar-body">
      {weeks.map((weekData, weekIndex) => (
        <CalendarWeek
          key={`week-${weekIndex}`}
          weekData={weekData}
          selectedDate={selectedDate}
          onDateChange={onDateChange}
          showSortMenus={showSortMenus}
        />
      ))}
    </div>
  )
}