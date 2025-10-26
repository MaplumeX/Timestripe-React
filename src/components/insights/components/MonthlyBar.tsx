/**
 * 组件：MonthlyBar
 * 职责：将 MonthStats 适配为通用 StatBar 的 BarData 结构并交给其渲染。
 * 设计：
 * - 轻薄适配层：仅做字段映射与参数透传，不做额外计算。
 */
import React from 'react'
import { MonthStats } from '../../../services/InsightService'
import { StatBar, BarData } from './StatBar'

/**
 * MonthlyBar 组件入参
 * @property month 月度统计数据。
 * @property maxValue 同系列最大值。
 * @property barHeight 柱高。
 * @property barWidth 柱宽。
 * @property x SVG 中的 X 坐标。
 */
interface MonthlyBarProps {
  month: MonthStats
  maxValue?: number
  barHeight?: number
  barWidth?: number
  x?: number
}

export const MonthlyBar: React.FC<MonthlyBarProps> = ({ 
  month, 
  maxValue = 1, 
  barHeight = 120, 
  barWidth = 24, 
  x = 0 
}) => {
  const barData: BarData = {
    label: month.monthLabel || '--月',
    completed: month.completed,
    pending: month.pending,
    total: month.total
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
