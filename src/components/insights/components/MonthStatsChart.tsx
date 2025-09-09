import React from 'react'
import { MonthlyStats } from '../../../services/InsightService'
import { WeeklyBar } from './WeeklyBar'

interface MonthStatsChartProps {
  monthData: MonthlyStats
}

// 图表配置常量
const CHART_CONFIG = {
  BAR_HEIGHT: 120,
  BAR_WIDTH: 24,
  BAR_GAP: 12,
  CHART_PADDING: 40,
  CHART_BOTTOM_SPACE: 60
} as const

export const MonthStatsChart: React.FC<MonthStatsChartProps> = ({ monthData }) => {
  const chartWidth = 4 * (CHART_CONFIG.BAR_WIDTH + CHART_CONFIG.BAR_GAP) - CHART_CONFIG.BAR_GAP + CHART_CONFIG.CHART_PADDING
  const chartHeight = CHART_CONFIG.BAR_HEIGHT + CHART_CONFIG.CHART_BOTTOM_SPACE
  
  // 计算最大值用于标准化高度
  const maxValue = Math.max(...monthData.weeks.map(week => week.total), 1)
  
  // 计算月度总计数据
  const monthTotals = monthData.weeks.reduce((acc, week) => ({
    completed: acc.completed + week.completed,
    pending: acc.pending + week.pending,
    total: acc.total + week.total
  }), { completed: 0, pending: 0, total: 0 })
  
  // 计算完成率（百分比，保留一位小数）
  const completionRate = monthTotals.total > 0 
    ? ((monthTotals.completed / monthTotals.total) * 100).toFixed(1)
    : '0.0'

  return (
    <div className="month-stats-chart">
      <svg 
        width={chartWidth} 
        height={chartHeight} 
        className="month-chart-svg"
        style={{ maxWidth: '100%', height: 'auto' }}
      >
        {/* 渲染4周的柱状图 */}
        {monthData.weeks.map((week, index) => {
          const x = 20 + index * (CHART_CONFIG.BAR_WIDTH + CHART_CONFIG.BAR_GAP)
          
          return (
            <WeeklyBar
              key={week.weekLabel}
              week={week}
              maxValue={maxValue}
              barHeight={CHART_CONFIG.BAR_HEIGHT}
              barWidth={CHART_CONFIG.BAR_WIDTH}
              x={x}
            />
          )
        })}
      </svg>
      
      {/* 月份标签 */}
      <div className="month-label">
        {monthData.monthLabel}
      </div>
      
      {/* 完成数显示 */}
      <div className="month-completed-count">
        已完成 {monthTotals.completed}/{monthTotals.total}
      </div>
      
      {/* 完成率显示 */}
      <div className="month-completion-rate">
        完成率 {completionRate}%
      </div>
    </div>
  )
}