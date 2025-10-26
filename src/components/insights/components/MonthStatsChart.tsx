/**
 * 组件：MonthStatsChart
 * 职责：渲染单个月份的 4 周堆叠柱状图（已完成/未完成/总数），并展示完成率等摘要。
 * 设计：
 * - CHART_CONFIG 常量集中控制图表尺寸与间距。
 * - 安全计算：maxValue 至少为 1，避免除零；monthTotals 用 reduce 汇总并派生完成率。
 */
import React from 'react'
import { MonthlyStats } from '../../../services/InsightService'
import { WeeklyBar } from './WeeklyBar'

/**
 * MonthStatsChart 组件入参
 * @property monthData 月度统计（含四周数据与标签）。
 */
interface MonthStatsChartProps {
  monthData: MonthlyStats
}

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
  
  const maxValue = Math.max(...monthData.weeks.map(week => week.total), 1)

  const monthTotals = monthData.weeks.reduce((acc, week) => ({
    completed: acc.completed + week.completed,
    pending: acc.pending + week.pending,
    total: acc.total + week.total
  }), { completed: 0, pending: 0, total: 0 })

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
      
      <div className="month-label">
        {monthData.monthLabel}
      </div>
      
      <div className="month-completed-count">
        已完成 {monthTotals.completed}/{monthTotals.total}
      </div>
      
      <div className="month-completion-rate">
        完成率 {completionRate}%
      </div>
    </div>
  )
}
