/**
 * 组件：YearStatsChart
 * 职责：渲染单个年份的 12 个月堆叠柱状图与完成率摘要。
 * 设计：
 * - CHART_CONFIG 控制整体布局与尺寸，避免散落魔数。
 * - 汇总：按月汇总已完成/未完成/总数并计算完成率，渲染图表与摘要文本。
 */
import React from 'react'
import { YearlyStats } from '../../../services/InsightService'
import { MonthlyBar } from './MonthlyBar'

/**
 * YearStatsChart 组件入参
 * @property yearData 年度统计（含 12 个月数据与标签）。
 */
interface YearStatsChartProps {
  yearData: YearlyStats
}

const CHART_CONFIG = {
  BAR_HEIGHT: 120,
  BAR_WIDTH: 20,
  BAR_GAP: 8,
  CHART_PADDING: 40,
  CHART_BOTTOM_SPACE: 60
} as const

export const YearStatsChart: React.FC<YearStatsChartProps> = ({ yearData }) => {
  const chartWidth = 12 * (CHART_CONFIG.BAR_WIDTH + CHART_CONFIG.BAR_GAP) - CHART_CONFIG.BAR_GAP + CHART_CONFIG.CHART_PADDING
  const chartHeight = CHART_CONFIG.BAR_HEIGHT + CHART_CONFIG.CHART_BOTTOM_SPACE
  
  const maxValue = Math.max(...yearData.months.map(month => month.total), 1)

  const yearTotals = yearData.months.reduce((acc, month) => ({
    completed: acc.completed + month.completed,
    pending: acc.pending + month.pending,
    total: acc.total + month.total
  }), { completed: 0, pending: 0, total: 0 })

  const completionRate = yearTotals.total > 0 
    ? ((yearTotals.completed / yearTotals.total) * 100).toFixed(1)
    : '0.0'

  return (
    <div className="year-stats-chart">
      <svg 
        width={chartWidth} 
        height={chartHeight} 
        className="year-chart-svg"
        style={{ maxWidth: '100%', height: 'auto' }}
      >
        {yearData.months.map((month, index) => {
          const x = 20 + index * (CHART_CONFIG.BAR_WIDTH + CHART_CONFIG.BAR_GAP)
          
          return (
            <MonthlyBar
              key={month.monthLabel}
              month={month}
              maxValue={maxValue}
              barHeight={CHART_CONFIG.BAR_HEIGHT}
              barWidth={CHART_CONFIG.BAR_WIDTH}
              x={x}
            />
          )
        })}
      </svg>
      
      <div className="year-label">
        {yearData.year}年
      </div>
      
      <div className="year-completed-count">
        已完成 {yearTotals.completed}/{yearTotals.total}
      </div>
      
      <div className="year-completion-rate">
        完成率 {completionRate}%
      </div>
    </div>
  )
}
