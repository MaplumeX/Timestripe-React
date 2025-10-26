/**
 * 组件：WeeklyBar
 * 职责：将 WeekStats 适配为通用 StatBar 的 BarData 结构并交给其渲染。
 * 设计：
 * - 轻薄适配层：不承担渲染细节，专注于数据映射与参数透传。
 */
import React from 'react'
import { WeekStats } from '../../../services/InsightService'
import { StatBar, BarData } from './StatBar'

/**
 * WeeklyBar 组件入参
 * @property week 周统计数据。
 * @property maxValue 同系列最大值。
 * @property barHeight 柱高。
 * @property barWidth 柱宽。
 * @property x SVG 中的 X 坐标。
 */
interface WeeklyBarProps {
  week: WeekStats
  maxValue?: number
  barHeight?: number
  barWidth?: number
  x?: number
}

export const WeeklyBar: React.FC<WeeklyBarProps> = ({ 
  week, 
  maxValue = 1, 
  barHeight = 120, 
  barWidth = 24, 
  x = 0 
}) => {
  const barData: BarData = {
    label: week.weekLabel || 'W--',
    completed: week.completed,
    pending: week.pending,
    total: week.total
  }

  return (
    <StatBar
      data={barData}
      maxValue={maxValue}
      barHeight={barHeight}
      barWidth={barWidth}
      x={x}
    />
  )
}
