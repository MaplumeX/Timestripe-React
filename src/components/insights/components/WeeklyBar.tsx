import React from 'react'
import { WeekStats } from '../../../services/InsightService'
import { StatBar, BarData } from './StatBar'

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
  // 转换数据格式到通用BarData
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