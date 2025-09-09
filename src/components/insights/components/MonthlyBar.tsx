import React from 'react'
import { MonthStats } from '../../../services/InsightService'
import { StatBar, BarData } from './StatBar'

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
  // 转换数据格式到通用BarData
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